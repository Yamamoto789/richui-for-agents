// Optional print adapter. The caller supplies the same image as figure.png or figure.jpg.
// Encode TeX metacharacters as literal glyphs. Never execute user-supplied TeX.
const literal=s=>Array.from(s,c=>/[\\{}%$#&_~^]/.test(c)?'\\char'+c.codePointAt(0)+'{}':/\s/.test(c)?' ':c).join('');
export function tikzFigure(points){
  if(!Array.isArray(points)||points.length>12)throw Error('Expected up to 12 points');
  const lines=points.map(({x,y,labelY=y,label})=>{
    if(typeof label!=='string'||![x,y,labelY].every(n=>Number.isFinite(n)&&n>=0&&n<=100))throw Error('Invalid label or image coordinates');
    const right=x>=50,edge=right?1:0,side=right?'west':'east';
    return `\\draw (${x/100},${(100-y)/100}) -- (${right ? .94 : .06},${(100-labelY)/100}) -- (${edge},${(100-labelY)/100}) node[anchor=${side}] {${literal(label)}};`;
  });
  return String.raw`\begin{tikzpicture}[font=\sffamily\small,line width=.5pt]
\node[anchor=south west,inner sep=0] (image) at (0,0) {\includegraphics[width=.62\linewidth]{figure}};
\begin{scope}[x={(image.south east)},y={(image.north west)}]
${lines.join('\n')}
\end{scope}
\end{tikzpicture}`;
}
