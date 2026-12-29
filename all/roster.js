const icons=[]
function loadMarks(lengths,data){
 const text=atob(data),bytes=new Uint8Array(text.length)
 for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i)
 const pack=new Blob([bytes],{type:'image/webp'})
 let offset=0
 for(const length of lengths){
  icons.push(URL.createObjectURL(pack.slice(offset,offset+length,'image/webp')))
  offset+=length
 }
}
