/* Tesseract worker with the Polish language data built in: pol-traineddata.js holds the .gz file as base64,
   so it can be served by any web server (also where .gz files are not allowed). Requests for pol.traineddata.gz
   are answered from it instead of the network. */
importScripts('pol-traineddata.js');
(function(){
  var bin=atob(self.TESS_POL),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  var orig=self.fetch.bind(self);
  self.fetch=function(url,opt){if(/pol\.traineddata(\.gz)?$/.test(String(url)))return Promise.resolve(new Response(u.slice(0)));return orig(url,opt)};
})();
importScripts('worker.min.js');
