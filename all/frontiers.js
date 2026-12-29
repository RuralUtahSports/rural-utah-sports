function mapColor(i){return T[i].c}
// Use the heavier double border for near-matches as well as identical colors.
const schoolRGB=teams.map(t=>t.c.slice(1).match(/../g).map(x=>parseInt(x,16)))
function similarColors(a,b){
 return schoolRGB[a].reduce((sum,v,k)=>sum+(v-schoolRGB[b][k])**2,0)<65**2
}
function boundaryPaths(owners){
 const paths=['','']
 for(const [i,j,path] of frontiers){
  const a=owners[i],b=owners[j]
  if(a!==b)paths[Number(similarColors(a,b))]+=path
 }
 return paths
}
