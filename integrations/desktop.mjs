// Reuse the installed Skill on demand. The npm package does not need a second
// copy of the runtime, a ZIP utility, a postinstall hook or another download.
import {readFileSync} from 'node:fs';
import {deflateRawSync} from 'node:zlib';
import {runtimeFiles} from './runtime-files.mjs';

// Fixed, small set of ASCII paths. No archive input or extraction.
function crc32(data){
  let crc=-1;
  for(const byte of data){
    crc^=byte;
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return ~crc>>>0;
}

export function desktopBundle(){
  const files=[['manifest.json','claude/manifest.json'],['LICENSE','../LICENSE'],
    ...runtimeFiles.map(f=>['server/'+f,'../skills/rich-ui/'+f])];
  const records=[],directory=[];
  let offset=0;
  for(const [name,path] of files){
    const raw=readFileSync(new URL(path,import.meta.url)),zip=deflateRawSync(raw,{level:9});
    const header=Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20,4);
    header.writeUInt16LE(8,8); // DEFLATE
    header.writeUInt16LE(33,12); // 1980-01-01
    header.writeUInt32LE(crc32(raw),14);
    header.writeUInt32LE(zip.length,18);
    header.writeUInt32LE(raw.length,22);
    header.writeUInt16LE(name.length,26);
    const entry=Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50);
    entry.writeUInt16LE(20,4);
    header.copy(entry,6,4);
    entry.writeUInt32LE(offset,42);
    const filename=Buffer.from(name);
    records.push(header,filename,zip);
    directory.push(entry,filename);
    offset+=header.length+filename.length+zip.length;
  }
  const index=Buffer.concat(directory),end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(files.length,8);
  end.writeUInt16LE(files.length,10);
  end.writeUInt32LE(index.length,12);
  end.writeUInt32LE(offset,16);
  return Buffer.concat([...records,index,end]);
}
