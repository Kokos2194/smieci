// Put the Harmonogram icon and name into Harmonogram.exe (renamed electron.exe), without Windows tools.
const fs=require('fs'),ResEdit=require('resedit');
const[exe,ico,version]=process.argv.slice(2);
const exeObj=ResEdit.NtExecutable.from(fs.readFileSync(exe),{ignoreCert:true});
const res=ResEdit.NtExecutableResource.from(exeObj);
const icon=ResEdit.Data.IconFile.from(fs.readFileSync(ico));
const groups=ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const g=groups[0];
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g?g.id:1,g?g.lang:1033,icon.icons.map(i=>i.data));
const vi=ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
const[a,b,c]=version.split('.').map(Number);
for(const l of vi.getAllLanguagesForStringValues()){
  vi.removeStringValue(l,'SquirrelAwareVersion');
  vi.setStringValues(l,{ProductName:'Harmonogram',FileDescription:'Harmonogram',InternalName:'Harmonogram',
    OriginalFilename:'Harmonogram.exe',CompanyName:'Harmonogram',LegalCopyright:'',ProductVersion:version,FileVersion:version});
}
vi.setFileVersion(a,b,c,0);vi.setProductVersion(a,b,c,0);
vi.outputToResourceEntries(res.entries);
res.outputResource(exeObj);
fs.writeFileSync(exe,Buffer.from(exeObj.generate()));
console.log('patched',exe);
