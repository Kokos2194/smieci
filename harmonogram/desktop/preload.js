const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('harmDesktop',{
  open:()=>ipcRenderer.invoke('open'),
  save:o=>ipcRenderer.invoke('save',o),
  print:o=>ipcRenderer.invoke('print',o),
  pdf:o=>ipcRenderer.invoke('pdf',o),
  pendingFile:()=>ipcRenderer.invoke('pending-file'),
  readPath:p=>ipcRenderer.invoke('read-path',p),
  onOpenPath:fn=>ipcRenderer.on('open-path',(e,p)=>fn(p))
});
