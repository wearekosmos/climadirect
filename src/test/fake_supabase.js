// Fake supabase-js for offline UI test: in-memory docs from export, admin session.
(function(){
  const docs = window.__DOCS__ || [];
  const ME = window.__ME__ || {email:"diego@wearekosmos.it",role:"admin",tabs:null};
  const users = [{email:"diego@wearekosmos.it",role:"admin",name:"Diego",tabs:null,added_by:"seed",created_at:"2026-12-06"}];
  if(ME.email!=="diego@wearekosmos.it")users.push({email:ME.email,role:ME.role,name:"Test",tabs:ME.tabs,added_by:"diego@wearekosmos.it",created_at:"2026-12-07"});
  const session = window.__NOSESSION__ ? null : {user:{email:ME.email}};
  // RLS emulation (mirrors public.can_see_collection)
  const COLTABS={installers:["partner","map"],coverage:["map"],competitors:["competitor"],retailers:["retail"],suppliers:["fornitori"],questions:["domande"],tasks:["task"],decisions:["decisioni"]};
  const canSee=col=>ME.role==="admin"||!ME.tabs||(COLTABS[col]||[]).some(t=>ME.tabs.includes(t));
  function q(table){
    const st={table,filters:[],op:"select"};
    const api={
      select(){st.op="select";return api;},
      eq(k,v){st.filters.push([k,v]);return api;},
      maybeSingle(){st.single=true;return api;},
      order(){return api;},
      match(o){Object.entries(o).forEach(([k,v])=>st.filters.push([k,v]));return api;},
      upsert(row){st.op="upsert";st.row=row;return api;},
      delete(){st.op="delete";return api;},
      then(res){
        const src = table==="docs"?docs:users;
        const hit = r=>st.filters.every(([k,v])=>r[k]===v);
        if(st.op==="select"){let out=src.filter(hit).filter(r=>table!=="docs"||canSee(r.collection)).map(r=>({...r}));if(table!=="docs"&&ME.role!=="admin")out=out.filter(u=>u.email===ME.email);return res({data:st.single?(out[0]||null):out,error:null});}
        if(st.op==="upsert"){const i=docs.findIndex(r=>r.collection===st.row.collection&&r.id===st.row.id);if(i<0)docs.push(st.row);else docs[i]=st.row;return res({data:null,error:null});}
        if(st.op==="delete"){for(let i=docs.length-1;i>=0;i--)if(hit(docs[i]))docs.splice(i,1);return res({data:null,error:null});}
      }
    };
    return api;
  }
  window.supabase={createClient(){return {
    from:q,
    rpc:async(name,args)=>{
      if(name==="current_role_desk")return {data:session?ME.role:null,error:null};
      if(name==="admin_set_user"){const tabs=args.p_role==="admin"?null:(args.p_tabs||null);const u=users.find(x=>x.email===args.p_email);if(u)Object.assign(u,{role:args.p_role,name:args.p_name||u.name,tabs});else users.push({email:args.p_email,role:args.p_role,name:args.p_name,tabs,added_by:"diego@wearekosmos.it"});window.__LASTSET__=args;return {error:null};}
      if(name==="admin_remove_user"){const i=users.findIndex(u=>u.email===args.p_email);if(i>=0)users.splice(i,1);return {error:null};}
      return {data:null,error:{message:"unknown rpc "+name}};
    },
    channel(){return {on(){return this;},subscribe(){return this;}};},
    auth:{
      getSession:async()=>({data:{session}}),
      onAuthStateChange(){},
      signInWithOtp:async({email})=>{window.__OTP__=email;return {error:null};},
      signOut:async()=>{}
    }
  };}};
})();
