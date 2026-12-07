// Fake supabase-js for offline UI test: in-memory docs from export, admin session.
(function(){
  const docs = window.__DOCS__ || [];
  const users = [{email:"diego@wearekosmos.it",role:"admin",name:"Diego",added_by:"seed",created_at:"2026-12-06"}];
  const session = window.__NOSESSION__ ? null : {user:{email:"diego@wearekosmos.it"}};
  function q(table){
    const st={table,filters:[],op:"select"};
    const api={
      select(){st.op="select";return api;},
      eq(k,v){st.filters.push([k,v]);return api;},
      order(){return api;},
      match(o){Object.entries(o).forEach(([k,v])=>st.filters.push([k,v]));return api;},
      upsert(row){st.op="upsert";st.row=row;return api;},
      delete(){st.op="delete";return api;},
      then(res){
        const src = table==="docs"?docs:users;
        const hit = r=>st.filters.every(([k,v])=>r[k]===v);
        if(st.op==="select") return res({data:src.filter(hit).map(r=>({...r})),error:null});
        if(st.op==="upsert"){const i=docs.findIndex(r=>r.collection===st.row.collection&&r.id===st.row.id);if(i<0)docs.push(st.row);else docs[i]=st.row;return res({data:null,error:null});}
        if(st.op==="delete"){for(let i=docs.length-1;i>=0;i--)if(hit(docs[i]))docs.splice(i,1);return res({data:null,error:null});}
      }
    };
    return api;
  }
  window.supabase={createClient(){return {
    from:q,
    rpc:async(name,args)=>{
      if(name==="current_role_desk")return {data:session?"admin":null,error:null};
      if(name==="admin_set_user"){users.push({email:args.p_email,role:args.p_role,name:args.p_name,added_by:"diego@wearekosmos.it"});return {error:null};}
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
