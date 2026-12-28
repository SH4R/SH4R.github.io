"use strict";

const desktopUI = (() => {
  const grid=document.querySelector(".desktop-files");
  const bell=document.querySelector("#notifications");
  const feed=document.querySelector("#notification-list");
  const popup=document.querySelector("#desktop-actions");
  const toast=document.querySelector("#desktop-toast");
  const selection=document.querySelector("#selection-box");
  const messages=[];
  let expiry, touchTimer, touchStart, suppressClick=false;

  function renderMessages(){
    bell.title=tr("Powiadomienia","Notifications");
    bell.setAttribute("aria-label",bell.title);
    const heading=document.createElement("strong");
    heading.textContent=bell.title;
    feed.replaceChildren(heading);
    for(const entry of messages){
      const row=document.createElement("p");
      const time=document.createElement("time");
      time.textContent=entry.time.toLocaleTimeString(tr("pl-PL","en-GB"),{hour:"2-digit",minute:"2-digit"});
      row.append(time,tr(entry.pl,entry.en));
      feed.append(row);
    }
    if(!messages.length){
      const empty=document.createElement("p");
      empty.textContent=tr("Brak powiadomień","No notifications");
      feed.append(empty);
    }else{
      feed.append(createButton(tr("Wyczyść listę","Clear list"),()=>{
        messages.length=0;
        renderMessages();
      }));
    }
    if(messages.length && !toast.hidden)toast.textContent=tr(messages[0].pl,messages[0].en);
  }

  function notify(pl,en){
    messages.unshift({pl,en,time:new Date()});
    messages.length=Math.min(20,messages.length);
    if(feed.hidden){
      bell.classList.add("unread");
      toast.hidden=false;
      clearTimeout(expiry);
      expiry=setTimeout(()=>toast.hidden=true,3200);
    }
    renderMessages();
  }
  function dismiss(){
    popup.hidden=feed.hidden=true;
    bell.setAttribute("aria-expanded","false");
  }
  bell.onclick=()=>{
    const open=feed.hidden;
    dismiss();
    start.open=false;
    if(open){
      feed.hidden=false;
      toast.hidden=true;
      bell.classList.remove("unread");
      bell.setAttribute("aria-expanded","true");
    }
  };
  renderMessages();
  window.addEventListener("localechange",()=>{dismiss();renderMessages()});
  window.addEventListener("resize",dismiss);
  window.addEventListener("resume",dismiss);
  document.addEventListener("pointerdown",e=>{
    if(!popup.contains(e.target) && !feed.contains(e.target) && !bell.contains(e.target))dismiss();
  },true);

  const icons=()=>grid.querySelectorAll(".shortcut");
  function mark(icon){
    for(const item of icons())item.classList.toggle("chosen",item===icon);
  }
  let boxStart;
  grid.addEventListener("pointerdown",e=>{
    if(e.button!==0 || !e.isPrimary || e.pointerType==="touch")return;
    const icon=e.target.closest(".shortcut");
    if(!icon?.classList.contains("chosen"))mark(icon);
    if(e.target!==grid)return;
    boxStart={x:e.clientX,y:e.clientY,id:e.pointerId};
    grid.setPointerCapture(e.pointerId);
  });
  grid.addEventListener("pointermove",e=>{
    if(!boxStart || boxStart.id!==e.pointerId)return;
    const left=Math.min(boxStart.x,e.clientX), top=Math.min(boxStart.y,e.clientY);
    const right=Math.max(boxStart.x,e.clientX), bottom=Math.max(boxStart.y,e.clientY);
    selection.hidden=false;
    Object.assign(selection.style,{left:left+"px",top:top+"px",width:right-left+"px",height:bottom-top+"px"});
    for(const item of icons()){
      const r=item.getBoundingClientRect();
      item.classList.toggle("chosen",r.left<right && r.right>left && r.top<bottom && r.bottom>top);
    }
  });
  grid.addEventListener("lostpointercapture",()=>{
    selection.hidden=true;
    boxStart=null;
  });

  function showActions(target,x,y){
    if(document.body.classList.contains("backstage-active"))return;
    dismiss();
    start.open=false;
    popup.replaceChildren();
    function action(label,fn){
      popup.append(createButton(label,()=>{dismiss();if(!document.body.classList.contains("backstage-active"))fn()}));
    }
    const file=target.closest(".shortcut,.explorer-entry");
    if(file){
      if(grid.contains(file))mark(file);
      action(tr("Otwórz","Open"),()=>file.click());
      action(tr("Właściwości","Properties"),()=>{
        const dialog=document.querySelector("#file-properties");
        dialog.querySelector("strong").textContent=tr("Właściwości","Properties");
        dialog.querySelector("pre").textContent=file.dataset.path+"\n\n"+file.dataset.permissions;
        const close=dialog.querySelector("button");
        close.textContent=tr("Zamknij","Close");
        close.onclick=()=>dialog.close();
        dialog.showModal();
      });
    }else if(grid.contains(target)){
      mark(null);
      action(tr("Otwórz terminal","Open terminal"),()=>openApp("terminal"));
      action(tr("Zaznacz wszystko","Select all"),()=>icons().forEach(item=>item.classList.add("chosen")));
      action(tr("Uporządkuj ikony","Arrange icons"),()=>{
        desktopGrid.arrange();
        notify("Uporządkowano ikony pulpitu.","Desktop icons arranged.");
      });
      action(tr("Ustawienia","Settings"),()=>openApp("settings"));
    }else{
      action(tr("Odśwież","Refresh"),()=>window.dispatchEvent(new Event("refreshfolder")));
      const hidden=document.querySelector("#hidden-files");
      action(hidden.getAttribute("aria-pressed")==="true"?tr("Ukryj ukryte pliki","Hide hidden files"):tr("Pokaż ukryte pliki","Show hidden files"),()=>hidden.click());
    }
    popup.hidden=false;
    popup.style.left=clamp(x,4,innerWidth-popup.offsetWidth-4)+"px";
    popup.style.top=clamp(y,4,innerHeight-popup.offsetHeight-4)+"px";
    popup.firstElementChild.focus({preventScroll:true});
  }
  const area=".desktop-files,#explorer-content.file-grid,.explorer-entry";
  document.addEventListener("contextmenu",e=>{
    if(!e.target.closest(area))return;
    e.preventDefault();
    clearTimeout(touchTimer);
    if(touchStart)suppressClick=true;
    showActions(e.target,e.clientX,e.clientY);
  });
  document.addEventListener("pointerdown",e=>{
    suppressClick=false;
    clearTimeout(touchTimer);
    if(!e.isPrimary || e.pointerType!=="touch" || !e.target.closest(area))return;
    touchStart=e;
    touchTimer=setTimeout(()=>{
      suppressClick=true;
      showActions(e.target,e.clientX,e.clientY);
    },520);
  },true);
  document.addEventListener("pointermove",e=>{
    if(touchStart && Math.hypot(e.clientX-touchStart.clientX,e.clientY-touchStart.clientY)>9)clearTimeout(touchTimer);
  });
  for(const name of ["pointerup","pointercancel"])document.addEventListener(name,()=>{
    clearTimeout(touchTimer);
    touchStart=null;
  });
  document.addEventListener("click",e=>{
    if(suppressClick && e.target.closest(area)){
      suppressClick=false;
      e.stopImmediatePropagation();
      return;
    }
    if(!e.target.closest(".shortcut") || !e.detail || document.body.classList.contains("backstage-active"))return;
    if(e.detail===1 && (e.pointerType==="mouse" || (!e.pointerType && matchMedia("(pointer:fine)").matches))){
      e.stopImmediatePropagation();
    }
  },true);
  return {notify,dismiss};
})();
