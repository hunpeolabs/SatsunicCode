// Parse/strip only. Never imports or evaluates candidate text.
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
if(process.platform!=='linux'||process.getuid?.()!==65534||process.getgid?.()!==65534||process.argv.length!==3||!['javascript','typescript'].includes(process.argv[2]))process.exit(70);
const source=readFileSync(0);
if(source.length<1||source.length>100000||Buffer.from(source.toString('utf8')).compare(source)!==0)process.exit(65);
try {
  const text=process.argv[2]==='typescript'?stripTypeScriptTypes(source.toString('utf8')):source.toString('utf8');
  const output=Buffer.from(text);
  if(output.length>100000)process.exit(65);
  process.stdout.write(output);
} catch {process.exit(65);}
