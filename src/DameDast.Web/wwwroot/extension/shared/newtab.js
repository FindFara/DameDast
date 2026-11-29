export function workbenchUrl(target) {
  if(!target)return null;
  const url=new URL(target);
  const local=url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname);
  if((url.protocol!=='https:'&&!local)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Invalid app address.');
  return url.origin+'/#workbench';
}
