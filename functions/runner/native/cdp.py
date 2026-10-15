"""Private root CDP pipe transport. No TCP listener, learner stdout or code evaluation here.
Pure packet validation may be unit-tested on the host; launching Chromium is Linux-root-only elsewhere.
"""
from __future__ import annotations
import json
import os
import selectors
import time

MAX_PACKET_BYTES = 524288
MAX_TOTAL_BYTES = 8388608
MAX_MESSAGES = 4096

class CdpFailure(Exception):
    pass

def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise CdpFailure("INVALID_CDP_PACKET")
        result[key] = value
    return result

def reject_constant(_):
    raise CdpFailure("INVALID_CDP_PACKET")

class PacketGuard:
    def __init__(self):
        self.bytes = 0
        self.messages = 0

    def accept(self, packet: bytes, requested_id: int, session_id: str | None):
        if type(packet) is not bytes or not 1 <= len(packet) <= MAX_PACKET_BYTES:
            raise CdpFailure("CDP_BOUNDS")
        self.bytes += len(packet)
        self.messages += 1
        if self.bytes > MAX_TOTAL_BYTES or self.messages > MAX_MESSAGES:
            raise CdpFailure("CDP_BOUNDS")
        try:
            value = json.loads(packet.decode("utf-8", "strict"), object_pairs_hook=unique, parse_constant=reject_constant)
        except (ValueError, UnicodeError, RecursionError) as error:
            raise CdpFailure("INVALID_CDP_PACKET") from error
        if type(value) is not dict:
            raise CdpFailure("INVALID_CDP_PACKET")
        if "id" not in value:
            # Browser notifications (including console) never carry outcome authority.
            if type(value.get("method")) is not str or len(value["method"]) > 128:
                raise CdpFailure("INVALID_CDP_PACKET")
            return None
        if type(value["id"]) is not int or value["id"] != requested_id or value.get("sessionId") != session_id:
            raise CdpFailure("FOREIGN_CDP_RESPONSE")
        if "error" in value or type(value.get("result")) is not dict:
            raise CdpFailure("CDP_COMMAND_FAILED")
        return value["result"]

class CdpPipe:
    """One outstanding command, exact monotonically assigned IDs and session response matching."""
    def __init__(self, reader: int, writer: int, deadline: float):
        if type(reader) is not int or type(writer) is not int or reader == writer:
            raise CdpFailure("INVALID_CDP_PIPE")
        self.reader, self.writer, self.deadline = reader, writer, deadline
        self.sequence = 0
        self.guard = PacketGuard()
        self.buffer = bytearray()
        os.set_blocking(reader, False)
        os.set_blocking(writer, False)

    def wait(self, fd, event):
        remaining = self.deadline - time.monotonic()
        if not 0 < remaining <= 60:
            raise CdpFailure("CDP_DEADLINE")
        with selectors.DefaultSelector() as selector:
            selector.register(fd, event)
            if not selector.select(remaining):
                raise CdpFailure("CDP_DEADLINE")

    def call(self, method: str, params: dict, session_id: str | None = None):
        if self.sequence >= MAX_MESSAGES or type(method) is not str or type(params) is not dict:
            raise CdpFailure("CDP_BOUNDS")
        self.sequence += 1
        request = {"id": self.sequence, "method": method, "params": params}
        if session_id is not None:
            request["sessionId"] = session_id
        wire = json.dumps(request, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8", "strict") + b"\0"
        if len(wire) > MAX_PACKET_BYTES:
            raise CdpFailure("CDP_BOUNDS")
        offset = 0
        while offset < len(wire):
            self.wait(self.writer, selectors.EVENT_WRITE)
            try:
                offset += os.write(self.writer, wire[offset:])
            except BlockingIOError:
                continue
            except (BrokenPipeError, OSError) as error:
                raise CdpFailure("CDP_CLOSED") from error
        while True:
            boundary = self.buffer.find(0)
            if boundary >= 0:
                packet = bytes(self.buffer[:boundary])
                del self.buffer[:boundary + 1]
                result = self.guard.accept(packet, self.sequence, session_id)
                if result is not None:
                    return result
                continue
            if len(self.buffer) > MAX_PACKET_BYTES:
                raise CdpFailure("CDP_BOUNDS")
            self.wait(self.reader, selectors.EVENT_READ)
            try:
                chunk = os.read(self.reader, 16384)
            except BlockingIOError:
                continue
            if not chunk:
                raise CdpFailure("CDP_CLOSED")
            self.buffer.extend(chunk)

    def close(self):
        for fd in (self.reader, self.writer):
            try:
                os.close(fd)
            except OSError:
                pass
