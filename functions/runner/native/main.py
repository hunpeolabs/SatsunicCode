"""Linux-root-only native PUBLIC supervisor. Never execute on a developer host.
Chromium sandbox is mandatory. Private CDP pipe descriptors are not exposed to a page.
This dormant implementation is not a qualified provider image or a Submit observer.
"""
from __future__ import annotations
import ctypes
import fcntl
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import resource
import signal
import stat
import struct
import subprocess
import sys
import tempfile
import time

ROOT = Path('/opt/satscode')
_SUPERVISOR = None
BROWSER = Path('/usr/lib/chromium/chromium')
BROWSER_UID = 65533

class NativeFailure(Exception):
    def __init__(self, category, code=70):
        self.category, self.code = category, code

def guard():
    if sys.platform != 'linux' or os.geteuid() != 0:
        raise NativeFailure('REMOTE_LINUX_IMAGE_REQUIRED')
    if any(value and (any(marker in key.upper() for marker in ('TOKEN','SECRET','PASSWORD','CREDENTIAL')) or key.upper().endswith('API_KEY') or key.upper() == 'SSH_AUTH_SOCK') for key, value in os.environ.items()):
        raise NativeFailure('CREDENTIALS_PRESENT')

def asset(path):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o022:
        raise NativeFailure('UNSAFE_IMAGE')
    return path.read_bytes()

def load_asset(path, name, manifest):
    raw = asset(path)
    if hashlib.sha256(raw).hexdigest() != manifest['assets'][str(path.relative_to(ROOT))]:
        raise NativeFailure('UNQUALIFIED_RUNTIME_IMAGE')
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def prctl(option, value):
    if ctypes.CDLL(None,use_errno=True).prctl(option,value,0,0,0) != 0:
        raise NativeFailure('SUPERVISION_UNAVAILABLE')

def browser_pids():
    entries = tuple(Path('/proc').iterdir())
    if len(entries) > 4096:
        raise NativeFailure('PROCESS_LIMIT')
    result = []
    for entry in entries:
        if not entry.name.isdecimal():
            continue
        try:
            uid = next(line for line in (entry/'status').read_text().splitlines() if line.startswith('Uid:')).split()[1:]
            if str(BROWSER_UID) in uid:
                result.append(int(entry.name))
        except (FileNotFoundError,ProcessLookupError):
            pass
    return result

def cleanup(process):
    # Parent exit does not mean asynchronously killed descendants are reaped.
    deadline = time.monotonic() + 2
    while time.monotonic() < deadline:
        if process.poll() is None:
            try: os.killpg(process.pid,signal.SIGKILL)
            except ProcessLookupError: pass
        for pid in browser_pids():
            try: os.kill(pid,signal.SIGKILL)
            except ProcessLookupError: pass
        remaining = deadline - time.monotonic()
        if remaining <= 0: break
        try: process.wait(timeout=min(.05, remaining))
        except subprocess.TimeoutExpired: continue
        while True:
            try:
                pid,_=os.waitpid(-1,os.WNOHANG)
                if pid==0: break
            except ChildProcessError: break
        if not browser_pids(): return
        remaining = deadline - time.monotonic()
        if remaining > 0: time.sleep(min(.01, remaining))
    raise NativeFailure('CLEANUP_UNCONFIRMED')

def launch(profile, memory_group):
    guard()
    if browser_pids(): raise NativeFailure('PRIOR_CHILD_PRESENT')
    for name in ('tmp','cache','config'):
        directory=profile/name;directory.mkdir(mode=0o700);os.chown(directory,BROWSER_UID,BROWSER_UID)
    # Preserve parent descriptors; only the forked child maps its private channel to Chromium slots3/4.
    reserved=[]
    for fd in (3,4):
        try: os.fstat(fd)
        except OSError:
            opened=os.open('/dev/null',os.O_RDWR|os.O_CLOEXEC)
            if opened!=fd:
                os.dup2(opened,fd);os.close(opened)
            reserved.append(fd)
    originals=(*os.pipe(),*os.pipe())
    channels=[]
    try:
        for fd in originals:channels.append(fcntl.fcntl(fd,fcntl.F_DUPFD_CLOEXEC,10))
    finally:
        for fd in originals:os.close(fd)
    command_read,command_write,response_read,response_write=channels
    def prepare_child():
        memory_group.enter_child()
        os.dup2(command_read,3)
        os.dup2(response_write,4)
        os.close(command_read);os.close(response_write)
        prctl(38,1) # NO_NEW_PRIVS. Never fall back to disabling the browser sandbox.
        resource.setrlimit(resource.RLIMIT_CORE,(0,0))
        resource.setrlimit(resource.RLIMIT_NPROC,(128,128))
        resource.setrlimit(resource.RLIMIT_NOFILE,(128,128))
        resource.setrlimit(resource.RLIMIT_CPU,(25,25))
        resource.setrlimit(resource.RLIMIT_FSIZE,(1048576,1048576))
        os.setgroups([]);os.setgid(BROWSER_UID);os.setuid(BROWSER_UID)
        prctl(1,signal.SIGKILL) # Set after setuid, which clears Linux parent-death signal.
    command=[str(BROWSER),'--headless','--remote-debugging-pipe',f'--user-data-dir={profile}',
        '--no-first-run','--disable-background-networking','--disable-component-update',
        '--disable-default-apps','--disable-extensions','--disable-sync','--disable-gpu',
        '--password-store=basic','--use-mock-keychain','--no-default-browser-check','about:blank']
    try:
        process=subprocess.Popen(command,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
            pass_fds=(3,4,command_read,response_write)+_SUPERVISOR.memory_pass_fds(memory_group),close_fds=True,start_new_session=True,preexec_fn=prepare_child,
            env={'PATH':'/usr/bin:/bin','HOME':str(profile),'TMPDIR':str(profile/'tmp'),
                'XDG_CACHE_HOME':str(profile/'cache'),'XDG_CONFIG_HOME':str(profile/'config'),'LANG':'C.UTF-8'},umask=0o077)
    except BaseException:
        for fd in (command_read,command_write,response_read,response_write): os.close(fd)
        raise NativeFailure('NATIVE_SANDBOX_UNAVAILABLE') from None
    finally:
        for fd in reserved:os.close(fd)
    os.close(command_read);os.close(response_write)
    return process,response_read,command_write

def json_text(value):
    return json.dumps(value,ensure_ascii=False,allow_nan=False,separators=(',',':'))

def remote_result(response):
    if response.get('exceptionDetails') or type(response.get('result')) is not dict:
        raise NativeFailure('RUNTIME_ERROR',127)
    return response['result']

def observe(pipe, data, observer_source, private=False, scenario=None):
    context=pipe.call('Target.createBrowserContext',{'disposeOnDetach':True})['browserContextId']
    if type(context) is not str or len(context)>128: raise NativeFailure('INVALID_CDP_IDENTITY')
    try:
        target=pipe.call('Target.createTarget',{'url':'about:blank','browserContextId':context})['targetId']
        session=pipe.call('Target.attachToTarget',{'targetId':target,'flatten':True})['sessionId']
        if type(session) is not str or len(session)>128: raise NativeFailure('INVALID_CDP_IDENTITY')
        expression=("("+observer_source+")("+json_text(data['program'])+")" if private else
            "(()=>{const f=document.createElement('iframe');document.body.appendChild(f);return f.contentWindow.eval("+json_text('('+observer_source+')')+")(window,"+json_text(data['program'])+");})()")
        installed=remote_result(pipe.call('Runtime.evaluate',{'expression':expression,'returnByValue':False},session))
        observer_id=installed.get('objectId')
        if type(observer_id) is not str or len(observer_id)>256: raise NativeFailure('INVALID_CDP_IDENTITY')
        # Import a single ESM blob in the learner realm. Root captures no expected outputs in this expression.
        # Browser URL/Blob constructors are captured before the candidate module can run.
        expression="(async()=>{const B=Blob,make=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);const u=make(new B(["+json_text(data['compiledSource'])+"],{type:'text/javascript'}));try{return await import(u)}finally{revoke(u)}})()"
        loaded=remote_result(pipe.call('Runtime.evaluate',{'expression':expression,'returnByValue':False,'awaitPromise':True},session))
        module_id=loaded.get('objectId')
        if type(module_id) is not str or len(module_id)>256: raise NativeFailure('INVALID_CDP_IDENTITY')
        def call(body,arguments=None,by_value=True):
            return remote_result(pipe.call('Runtime.callFunctionOn',{'objectId':observer_id,'functionDeclaration':body,
                'arguments':arguments or [],'returnByValue':by_value},session))
        if private:call('function(module,scenario){this.start(module,scenario);}',[{'objectId':module_id},{'value':scenario}])
        else:call('function(module){this.start(module);}',[{'objectId':module_id}])
        for _ in range(2048):
            status=call('function(){return this.state();}').get('value')
            if type(status) is not dict or set(status)!={'finished','faulted','brandExpected'} or type(status['faulted']) is not bool or type(status['finished']) is not bool:
                raise NativeFailure('INVALID_OBSERVER_STATE')
            if status['faulted']: raise NativeFailure('RUNTIME_ERROR',127)
            if status['finished']:
                text=call('function(){return this.result();}').get('value')
                if type(text) is not str: raise NativeFailure('INVALID_OBSERVER_RESULT')
                raw=text.encode('utf-8','strict')
                if len(raw)>65536: raise NativeFailure('OUTPUT_LIMIT')
                return raw
            if status['brandExpected'] is not None:
                if status['brandExpected'] not in ('generator','promise'): raise NativeFailure('INVALID_OBSERVER_STATE')
                target=call('function(){return this.brandTarget();}',by_value=False)
                if target.get('subtype')!=status['brandExpected']: raise NativeFailure('RUNTIME_ERROR',127)
                call('function(){this.confirmBrand();}')
                if 'objectId' in target: pipe.call('Runtime.releaseObject',{'objectId':target['objectId']},session)
        raise NativeFailure('OBSERVER_POLL_LIMIT')
    finally:
        # A close failure never produces a complete bundle. Final UID/process cleanup still runs.
        pipe.call('Target.disposeBrowserContext',{'browserContextId':context})

def execute_native(raw, manifest, supervisor):
    request_module=load_asset(ROOT/'native/request.py','native_request',manifest)
    cdp=load_asset(ROOT/'native/cdp.py','native_cdp',manifest)
    selection=json.loads(raw.decode('utf-8','strict'))
    private=selection.get('format')=='feedcode-native-private-input-v1'
    registry_path=ROOT/'native'/('private-programs.json' if private else 'public-programs.json')
    registry=json.loads(asset(registry_path))
    if hashlib.sha256(asset(registry_path)).hexdigest()!=manifest['assets'][str(registry_path.relative_to(ROOT))]:
        raise NativeFailure('UNQUALIFIED_RUNTIME_IMAGE')
    data=(request_module.decode_private_request(raw,registry['programs']) if private else request_module.decode_public_request(raw,registry['programs']))
    observer_path=ROOT/'native'/('private-observer.js' if private else 'observer.js')
    observer_bytes=asset(observer_path)
    if hashlib.sha256(observer_bytes).hexdigest()!=manifest['assets'][str(observer_path.relative_to(ROOT))] or hashlib.sha256(asset(BROWSER)).hexdigest()!=manifest['native']['browserSha256']:
        raise NativeFailure('UNQUALIFIED_RUNTIME_IMAGE')
    parser=ROOT/'native/parse-source.mjs'
    if hashlib.sha256(asset(parser)).hexdigest()!=manifest['assets']['native/parse-source.mjs']:
        raise NativeFailure('UNQUALIFIED_RUNTIME_IMAGE')
    node=Path('/opt/node/bin/node')
    if hashlib.sha256(asset(node)).hexdigest()!=manifest['runtimes']['javascript']['sha256']:
        raise NativeFailure('UNQUALIFIED_RUNTIME_IMAGE')
    started=time.monotonic();deadline=started+25;compile_start=started
    work=Path('/work');info=work.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid!=0 or info.st_mode&0o022: raise NativeFailure('UNSAFE_IMAGE')
    with tempfile.TemporaryDirectory(dir=work,prefix='native-') as directory:
        scratch=Path(directory);scratch.chmod(0o755)
        try:
            code,parsed,_=supervisor.run_child([str(node),str(parser),data['language']],data['source'].encode('utf-8'),scratch,min(deadline,time.monotonic()+2),104096)
        except supervisor.SupervisorFailure as error:
            if error.category=='MEMORY_LIMIT':raise NativeFailure('MEMORY_LIMIT',137) from None
            if error.category=='UNKNOWN_CHILD_KILL':raise NativeFailure('NATIVE_SUPERVISION_FAILED') from None
            raise NativeFailure('COMPILE_TIME_LIMIT',124) if error.category=='TIME_LIMIT' else NativeFailure('COMPILE_OUTPUT_LIMIT',125) from None
        if code!=0: raise NativeFailure('COMPILE_ERROR',126)
        if len(parsed)>100000:raise NativeFailure('COMPILER_PROTOCOL_FAILURE')
        try:
            code,checked,_=supervisor.run_child([str(node),'--input-type=module','--check'],parsed,scratch,min(deadline,time.monotonic()+2),4096)
        except supervisor.SupervisorFailure as error:
            if error.category=='MEMORY_LIMIT':raise NativeFailure('MEMORY_LIMIT',137) from None
            if error.category=='UNKNOWN_CHILD_KILL':raise NativeFailure('NATIVE_SUPERVISION_FAILED') from None
            raise NativeFailure('COMPILE_TIME_LIMIT',124) if error.category=='TIME_LIMIT' else NativeFailure('COMPILE_OUTPUT_LIMIT',125) from None
        if code!=0: raise NativeFailure('COMPILE_ERROR',126)
        if checked:raise NativeFailure('COMPILER_PROTOCOL_FAILURE')
        data['compiledSource']=parsed.decode('utf-8','strict')
        compile_ms=(time.monotonic()-compile_start)*1000
        profile=scratch/'profile';profile.mkdir(mode=0o700);os.chown(profile,BROWSER_UID,BROWSER_UID)
        launch_start=time.monotonic();process=None;pipe=None
        try:
            memory_group=supervisor.learner_memory_group()
            process,reader,writer=launch(profile,memory_group)
            pipe=cdp.CdpPipe(reader,writer,min(deadline,time.monotonic()+10))
            version=pipe.call('Browser.getVersion',{})
            if version.get('product')!=manifest['native']['product']: raise NativeFailure('UNQUALIFIED_RUNTIME_IMAGE')
            launch_ms=(time.monotonic()-launch_start)*1000
            observe_start=time.monotonic();outputs=[];payload_bytes=0
            cases=data['cases'] if private else [{'caseId':'case-0001','scenario':None}]
            for row in cases:
                pipe.deadline=min(deadline,time.monotonic()+2)
                output=observe(pipe,data,observer_bytes.decode('utf-8','strict'),private,row['scenario'])
                payload_bytes+=len(output)
                if payload_bytes>65536:raise NativeFailure('OUTPUT_LIMIT')
                outputs.append(output)
            observer_ms=(time.monotonic()-observe_start)*1000
            if memory_group.oom_killed():raise NativeFailure('MEMORY_LIMIT',137)
        except cdp.CdpFailure as error:
            try:
                supervisor.check_child_exit(memory_group, process.poll() if process else None)
            except supervisor.SupervisorFailure as failure:
                if failure.category=='MEMORY_LIMIT':raise NativeFailure('MEMORY_LIMIT',137) from None
                raise NativeFailure('NATIVE_SUPERVISION_FAILED') from None
            raise NativeFailure('TIME_LIMIT',124) if str(error)=='CDP_DEADLINE' else NativeFailure('NATIVE_SUPERVISION_FAILED') from None
        finally:
            clean_start=time.monotonic()
            if pipe: pipe.close()
            if process: cleanup(process)
            cleanup_ms=(time.monotonic()-clean_start)*1000
        timing={'format':'feedcode-native-supervisor-timing-v1','compileMs':compile_ms,'launchMs':launch_ms,
            'observerMs':observer_ms,'cleanupMs':cleanup_ms,'totalMs':(time.monotonic()-started)*1000}
        fd=os.open('/run/feedcode/timing.json',os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
        with os.fdopen(fd,'wb') as file:file.write(json_text(timing).encode('utf-8'))
        # Distinct native protocol magic: never reinterpret a native trace as JSON-solve output.
        return b'DSAN0001'+struct.pack('>HHI',len(outputs),0,0)+b''.join(struct.pack('>HHI',i,0,len(output))+output for i,output in enumerate(outputs))

def main():
    global _SUPERVISOR
    guard()
    if sys.argv[1:]: raise NativeFailure('INVALID_ENTRYPOINT')
    prctl(4,0);prctl(36,1)
    manifest=json.loads(asset(ROOT/'runtime-manifest.json'))
    supervisor=load_asset(ROOT/'supervisor.py','native_json_supervisor',manifest)
    _SUPERVISOR=supervisor
    state=Path('/run/feedcode');info=state.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid!=0 or info.st_mode&0o077: raise NativeFailure('UNSAFE_IMAGE')
    fd=os.open(state/'job-claimed',os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd)
    raw=supervisor.read_input(time.monotonic()+15)
    supervisor.remember_input(raw)
    value=json.loads(raw.decode('utf-8','strict'))
    if type(value) is dict and value.get('format') in ('feedcode-native-public-input-v1','feedcode-native-private-input-v1'):
        frame=execute_native(raw,manifest,supervisor)
        # Same bounded ASCII transport, with independently versioned native frame magic.
        import base64
        envelope=b'DSAB0001:'+hashlib.sha256(raw).hexdigest().encode('ascii')+b':'+hashlib.sha256(frame).hexdigest().encode('ascii')+b':'+base64.b64encode(frame)+b'\n'
    else:
        try:frame=supervisor.execute_one_job(raw)
        except supervisor.SupervisorFailure as failure:raise NativeFailure(failure.category,failure.exit_code) from None
        envelope=supervisor.encode_envelope(frame,raw)
    supervisor.write_protected_output(envelope)
    sys.stdout.buffer.write(envelope);sys.stdout.buffer.flush()

if __name__=='__main__':
    try:main()
    except NativeFailure as error:
        try:
            if _SUPERVISOR:_SUPERVISOR.write_protected_failure(error.category)
        except BaseException:pass
        sys.stderr.write(error.category+'\n');sys.exit(error.code)
    except BaseException:
        try:
            if _SUPERVISOR:_SUPERVISOR.write_protected_failure('NATIVE_SUPERVISION_FAILED')
        except BaseException:pass
        sys.stderr.write('NATIVE_SUPERVISION_FAILED\n');sys.exit(70)
