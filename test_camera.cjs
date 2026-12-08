const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const a=source.indexOf('    function stopCamera() {'), b=source.indexOf('    // ---------------- UI ----------------',a);
assert.ok(a>=0 && b>a);
const cameraCode=source.slice(a,b);
function fixture(){
 const pending=[]; const video={srcObject:null,play:async()=>{}}; let frames=0;
 const f=new Function('navigator','video','canvas','context','errorBox','setRunningState','refreshCameras','processFrame','cancelAnimationFrame','let stream=null,animationFrameId=null,prevFrame=null,selectedDeviceId="",cameraGeneration=0;\n'+cameraCode+'\nreturn {startCamera,stopCamera};')({mediaDevices:{getUserMedia:()=>new Promise(resolve=>pending.push(resolve))}},video,{width:0,height:0},{clearRect(){}},{textContent:''},()=>{},async()=>{},()=>{frames++},()=>{});
 return {...f,pending,video,frames:()=>frames};
}
function fakeStream(){const track={stopped:false,stop(){this.stopped=true}};return {track,getTracks:()=>[track],getVideoTracks:()=>[]};}
test('stop cancels a pending acquisition and releases its tracks',async()=>{
 const f=fixture(),late=fakeStream();const task=f.startCamera();f.stopCamera();f.pending[0](late);await task;
 assert.equal(late.track.stopped,true);assert.equal(f.video.srcObject,null);assert.equal(f.frames(),0);
});
test('a stale acquisition cannot replace the newer stream',async()=>{
 const f=fixture(),older=fakeStream(),newer=fakeStream();const a=f.startCamera(),b=f.startCamera();f.pending[1](newer);await b;f.pending[0](older);await a;
 assert.equal(older.track.stopped,true);assert.equal(newer.track.stopped,false);assert.equal(f.video.srcObject,newer);assert.equal(f.frames(),1);f.stopCamera();assert.equal(newer.track.stopped,true);
});
