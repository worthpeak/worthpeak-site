import os,sys,socket,base64,select
from urllib.parse import urlparse
p=urlparse(os.environ.get('https_proxy') or os.environ.get('HTTPS_PROXY') or '')
host,port=sys.argv[1],int(sys.argv[2])
s=socket.create_connection((p.hostname,p.port or 3128),timeout=20)
req=f"CONNECT {host}:{port} HTTP/1.1\r\nHost: {host}:{port}\r\n"
if p.username:
    req+="Proxy-Authorization: Basic "+base64.b64encode(f"{p.username}:{p.password or ''}".encode()).decode()+"\r\n"
s.sendall((req+"\r\n").encode())
buf=b''
while b'\r\n\r\n' not in buf:
    chunk=s.recv(4096)
    if not chunk: raise SystemExit('proxy fechou')
    buf+=chunk
if b' 200 ' not in buf.split(b'\r\n')[0]: raise SystemExit('proxy recusou')
os.set_blocking(0,False)
while True:
    r,_,_=select.select([s,0],[],[],60)
    if not r: break
    for src in r:
        data=src.recv(65536) if src is s else os.read(0,65536)
        if not data: raise SystemExit(0)
        if src is s: os.write(1,data)
        else: s.sendall(data)
