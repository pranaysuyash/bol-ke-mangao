"""Run inside an isolated speech container; never sends real or billable audio."""
import http.client
import socket
import threading
import time

stalled = socket.create_connection(('127.0.0.1', 8001), timeout=3)
stalled.sendall(b'POST /transcribe HTTP/1.1\r\nHost: localhost\r\nContent-Length: 100\r\n\r\nx')
time.sleep(0.2)
other = http.client.HTTPConnection('127.0.0.1', 8001, timeout=3)
other.request('POST', '/transcribe', b'invalid')
busy = other.getresponse()
assert busy.status == 503, busy.status
busy.read()
stalled.settimeout(3)
reply = stalled.recv(1024)
assert b'408' in reply, reply
stalled.close()
again = http.client.HTTPConnection('127.0.0.1', 8001, timeout=3)
again.request('POST', '/transcribe', b'invalid')
result = again.getresponse()
assert result.status == 422, result.status
result.read()

for path in ('/transcribe', '/speak'):
    slow = socket.create_connection(('127.0.0.1', 8001), timeout=3)
    slow.sendall(f'POST {path} HTTP/1.1\r\nHost: localhost\r\nContent-Length: 100\r\n\r\nx'.encode())
    def trickle():
        try:
            for _ in range(15):
                time.sleep(0.15)
                slow.sendall(b'x')
        except OSError:
            pass
    sender = threading.Thread(target=trickle)
    sender.start()
    slow.settimeout(3)
    reply = slow.recv(1024)
    assert b'408' in reply, (path, reply)
    sender.join()
    slow.close()
print('busy slot, absolute body deadlines, and recovery verified')
