export type Initial={owner:string,version:number,data:Record<string,unknown>};
export function createStore(initial:Initial,report:(message:string)=>void, saveShopping:(input:unknown)=>Promise<string>){
  const data={...initial.data};
  const owner=initial.owner;
  let version=initial.version;
  let pending:Record<string,unknown>={};
  let saving=false, failed=false;
  let queue=Promise.resolve();
  const local=(key:string)=>!owner || ['fudo:catalog:overrides:v2','fudo:catalog:preview:v2'].includes(key);
  async function send(){
    if(failed||!Object.keys(pending).length)return;
    saving=true;
    report('Зберігаємо…');
    try{
      while(Object.keys(pending).length){
        const changes=pending;
        pending={};
        const result=await saveShopping({owner,version,changes});
        if(result!=='ok'){
          failed=true;
          report(result==='conflict'?'Зміни не збережено. Дані оновлено в іншій вкладці. Перезавантажте сторінку.':
          result==='session'?'Сесія змінилась. Увійдіть повторно.':'Зміни не збережено. Перевірте дані та перезавантажте сторінку.');
          return;
        }
        version++;
      }
      report('');
    }catch{
      failed=true;
      report('Не вдалося підтвердити збереження. Перевірте підключення та перезавантажте сторінку.');
    }finally{saving=false;}
  }
  function setItem(key:string,value:string|null){
    if(local(key)){
      if(value===null)window.localStorage.removeItem(key);
      else window.localStorage.setItem(key,value);
      return;
    }
    if((JSON.stringify(data[key]??null)=== (value??'null')))return;
    data[key]=pending[key]=value===null?null:JSON.parse(value);
    queue=queue.then(send);
  }
  return {owner,setItem,removeItem:(key:string)=>setItem(key,null),
    getItem:(key:string)=>local(key)?window.localStorage.getItem(key):
      data[key]==null?null:JSON.stringify(data[key]),
    busy:()=>saving||failed||Object.keys(pending).length>0,
    flush:async()=>{await queue;return !failed;}
  };
}
