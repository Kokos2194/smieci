// Desktop shell for Harmonogram: one window with the same index.html as the web version,
// plus native Save/Open dialogs, printing and PDF export (window.harmDesktop in preload.js).
const {app,BrowserWindow,Menu,ipcMain,dialog,shell}=require('electron');
const fs=require('fs'),path=require('path');

app.commandLine.appendSwitch('lang','pl');   // Polish date fields (dd.mm.rrrr) and dialogs
if(!app.requestSingleInstanceLock()){app.quit()}
let win=null;
// a file given on the command line (e.g. "Otwórz za pomocą → Harmonogram")
const argFile=argv=>argv.slice(1).find(a=>/\.(json|gan)$/i.test(a)&&fs.existsSync(a));
let pendingFile=argFile(process.argv);

function create(){
  win=new BrowserWindow({
    width:1400,height:900,minWidth:640,minHeight:420,show:false,title:'Harmonogram',
    icon:path.join(__dirname,'icon.png'),backgroundColor:'#F4F4F1',autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,spellcheck:false}
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname,'app','index.html'));
  win.once('ready-to-show',()=>{win.maximize();win.show()});
  // links to web pages open in the normal browser, never inside the app
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))shell.openExternal(url);return{action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith('file:')){e.preventDefault();shell.openExternal(url)}});
}
app.on('second-instance',(e,argv)=>{
  if(!win)return;if(win.isMinimized())win.restore();win.focus();
  const f=argFile(argv);if(f)win.webContents.send('open-path',f);
});
app.whenReady().then(create);
app.on('window-all-closed',()=>app.quit());

const filters={json:[{name:'Harmonogram',extensions:['json']}],gan:[{name:'Harmonogram lub GanttProject',extensions:['json','gan']}],
  pdf:[{name:'PDF',extensions:['pdf']}],csv:[{name:'CSV (Excel)',extensions:['csv']}]};
const readOut=p=>({path:p,name:path.basename(p),text:fs.readFileSync(p,'utf8')});

ipcMain.handle('pending-file',()=>{const f=pendingFile;pendingFile=null;return f?readOut(f):null});
ipcMain.handle('read-path',(e,p)=>readOut(p));
ipcMain.handle('open',async()=>{
  const r=await dialog.showOpenDialog(win,{title:'Otwórz harmonogram',filters:filters.gan,properties:['openFile']});
  return r.canceled||!r.filePaths[0]?null:readOut(r.filePaths[0]);
});
// save a text file: to the given path, or ask where (Zapisz jako / first save / export)
ipcMain.handle('save',async(e,o)=>{
  let p=o.path;
  if(!p||o.ask){
    const r=await dialog.showSaveDialog(win,{title:o.title||'Zapisz',defaultPath:p||o.name,filters:filters[o.kind]||filters.json});
    if(r.canceled||!r.filePath)return null;p=r.filePath;
  }
  fs.writeFileSync(p,o.data,'utf8');
  return{path:p,name:path.basename(p)};
});
const mm=v=>Math.round(v*1000);   // Electron page sizes are in microns
ipcMain.handle('print',(e,o)=>new Promise(res=>{
  win.webContents.print({silent:false,printBackground:true,margins:{marginType:'none'},
    pageSize:{width:mm(o.w),height:mm(o.h)}},(ok,err)=>res({ok,err}));
}));
ipcMain.handle('pdf',async(e,o)=>{
  const r=await dialog.showSaveDialog(win,{title:'Zapisz PDF',defaultPath:o.name,filters:filters.pdf});
  if(r.canceled||!r.filePath)return null;
  const buf=await win.webContents.printToPDF({printBackground:true,preferCSSPageSize:true,margins:{top:0,bottom:0,left:0,right:0}});
  fs.writeFileSync(r.filePath,buf);
  shell.openPath(r.filePath);
  return{path:r.filePath};
});
