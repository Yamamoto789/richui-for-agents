// Reusable prompts and unencoded examples. Only the host reads the local files.
import {readFileSync} from 'node:fs';
import {createAdapter} from '../provider-tools.mjs';
const aral='https://science.nasa.gov/earth/earth-observatory/the-aral-sea-loses-its-eastern-lobe-84437/';
const photo='https://science.nasa.gov/resource/earthrise/';
const data=file=>'data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+
  readFileSync(new URL('../assets/figures/'+file,import.meta.url)).toString('base64');
const satellite=file=>({kind:'web',credit:'NASA Earth Observatory · Jesse Allen / LAADS',url:aral,data:data(file)});
export const images={
  past:satellite('2000238.jpg'),recent:satellite('2014231.jpg'),
  lunar:{kind:'web',credit:'NASA',url:photo,data:data('earth.jpg')},
  roots:{kind:'generated',data:data('roots.jpg')}
};
export function figures(locale){
  const t=(en,tw,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const point=(x,y,label,detail)=>({x,y,label,detail});
  function lesson(title,mode,items,host=true){
    const doc={locale,title,blocks:[{type:'gallery',mode,items}]};
    return createAdapter({delivery:'structured',images:host?images:undefined}).present(doc).view;
  }
  const network=[
    [t('Topology','實體連線','物理连接'),t('Follow the links from the client to the router and two destinations.','從用戶端看向路由器，再找出兩條分支。','从客户端看向路由器，再找出两条分支。')],
    [t('Cached','快取命中','缓存命中'),t('The green request stops at the cache. No origin request is needed.','綠色請求在快取取得資料，不必再到來源伺服器。','绿色请求在缓存取得数据，无须再到源服务器。')],
    [t('Bypass','略過快取','绕过缓存'),t('The blue request goes to the origin, which queries the data store. Only outgoing paths are shown.','藍線經由來源伺服器查詢資料庫。此圖只畫去程。','蓝线经由源服务器查询数据库。此图只画去程。')]
  ];
  return {
    aral:lesson(t('A changing shoreline','消退的鹹海岸線','消退的咸海岸线'),'wipe',[
      {image:'past',title:'2000 · 08 · 25',detail:t('Look east of the long island. Black outlines mark the approximate 1960 shore.','留意長島東面的水域。黑線為約 1960 年的岸線。','留意长岛东面的水域。黑线为约 1960 年的岸线。'),points:[point(46,56,t('Eastern basin','東部湖盆','东部湖盆'),t('The green area is water.','綠色區域是水面。','绿色区域是水面。'))]},
      {image:'recent',title:'2014 · 08 · 19',detail:t('In this image the eastern basin is dry. A narrow western strip remains.','這一天東部湖盆已乾涸，西側仍有狹長水面。','这一天东部湖盆已干涸，西侧仍有狭长水面。'),points:[point(22,52,t('Western basin','西部湖盆'),t('Water remains along this edge.','這一側仍有水。','这一侧仍有水。'))]}
    ]),
    photo:lesson(t('Reading Earthrise','解讀《地出》','解读《地出》'),'steps',[
      {image:'lunar',title:t('A frame with no sky above','當地平線不在下方','当地平线不在下方'),detail:t('Follow the curve from top left, then look toward the small bright disc.','先沿著左上角的弧線往下看，再看右方的小亮點。','先沿着左上角的弧线往下看，再看右方的小亮点。'),
       points:[point(30,36,t('Foreground','前景'),t('Surface textures give the Moon visual weight.','月面紋理讓前景更有重量。','月面纹理让前景更有重量。')),point(73,26,t('Negative space','留白'),t('Darkness separates the two bodies.','深色空間分隔兩個天體。','深色空间分隔两个天体。')),point(75,59,t('Focal point','焦點','焦点'),t('The bright Earth stands out against black.','地球的亮面與黑色背景形成對比。','地球的亮面与黑色背景形成对比。'))]}
    ]),
    network:lesson(t('Three views of one network','同一網路的三種視圖','同一网络的三种视图'),'layers',network.map(([title,detail],i)=>({image:data('net'+i+'.png'),title,
      points:[{...point(...[
        [34,38,t('Router','路由器')],
        [64,12,t('Cache','快取','缓存')],
        [64,65,t('Origin','來源伺服器','源服务器')]
      ][i],detail),labelY:[13,23,42][i]}]})),false),
    roots:lesson(t('Where do the roots come from?','根從哪裡來？','根从哪里来？'),'steps',[
      {image:'roots',title:t('Grafting and air layering','嫁接與高壓繁殖','嫁接与高压繁殖'),detail:t('Compare the base on the left with the wrapped branch on the right.','比較左方樹幹底部與右方包覆處。','比较左方树干底部与右方包裹处。'),points:[
        point(23,57,t('Graft union','嫁接口'),t('The scion joins a rooted stock.','接穗與已有根系的砧木接合。','接穗与已有根系的砧木接合。')),
        point(73,58,t('New roots','新根'),t('The attached branch grows its own roots.','枝條仍連著母樹就長出自己的根。','枝条仍连着母树就长出自己的根。'))]}
    ])
  };
}
