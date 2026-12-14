export const $=s=>document.querySelector(s)
export const icon=s=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+s+'</svg>'
export const audioIcon=on=>icon('<path d="M3 9h4l5-5v16l-5-5H3z"/>'+(on?'<path d="M16 8q4 4 0 8M19 4q8 8 0 16"/>':'<path d="m16 9 6 6m0-6-6 6"/>'))
export const powers=[
  ['Impact','Break a tight cluster at the point of contact.',icon('<circle cx="12" cy="12" r="7"/><path d="M2 12h6m8 0h6M12 2v6m0 8v6"/><circle cx="12" cy="12" r="1"/>')],
  ['Arc','Send a bolt across a line of panels.',icon('<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>')],
  ['Meteor','Drop a burning mass through the roof.',icon('<path d="m3.3 13 9-10M11 21 21 10m-7 0 7-7"/><circle cx="8" cy="16" r="5.6"/><path d="M6 17q0 1 2 1"/>')],
  ['Vortex','Pull fragments into a gravity well.',icon('<ellipse cx="12" cy="12" rx="11" ry="3" transform="rotate(-27 12 12)"/><path d="M5 13A7 7 0 0 1 18 8M6 16a7 7 0 0 0 13-5"/>')],
  ['Quake','Send three seismic pulses across the house.',icon('<path d="M1 12h5l2-6 3 14 3-17 3 13 2-4h4"/>')]
]
export function initUI(){
  $('#sound').innerHTML=audioIcon(true)
  $('#view').innerHTML=icon('<path d="M4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>')
  $('#reset').innerHTML=icon('<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>')+'Rebuild'
  $('#plan').innerHTML=icon('<path d="M3 4h18v16H3zM3 13h8m0-9v5m0 4v7m5-9h5"/>')+'Blueprint'
  $('#inventory').innerHTML=powers.map(([name,desc,art],i)=>'<button aria-label="'+name+'" title="'+desc+'"><kbd>0'+(i+1)+'</kbd>'+art+'<span>'+name+'</span></button>').join('')
  $('#guideList').innerHTML=powers.map(([name,desc,art])=>'<div>'+art+'<span><em>'+name+'</em> · '+desc+'</span></div>').join('')
  $('#hint').innerHTML=matchMedia('(pointer:coarse)').matches?'Tap to fire &nbsp; / &nbsp; Drag to orbit &nbsp; / &nbsp; Pinch to zoom':'Click to fire &nbsp; / &nbsp; Drag to orbit &nbsp; / &nbsp; Scroll to zoom'
}
