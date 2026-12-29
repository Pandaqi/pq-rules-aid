import { colors } from "./colors.ts";

export const style = `${colors}.ws-editor{--ws-corner:var(--theme-corner,8px);container-type:inline-size;background:var(--ws-paper);color:var(--ws-ink);font:15px/1.5 var(--theme-font-body,system-ui,sans-serif);text-align:start}
.ws-editor *{box-sizing:border-box}
.ws-editor [hidden]{display:none!important}
.ws-bar,.ws-tabs,.ws-notice{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;padding:.4rem 0}
.ws-bar span{flex:1}
.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) button,.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) select,.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) input,.ws-editor .ws-field textarea{font:inherit;color:inherit;background:var(--ws-paper);border:1px solid var(--ws-line);border-radius:var(--ws-corner);padding:.35rem .7rem;min-height:2.4rem}
.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) button{cursor:pointer}
.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) button:hover{border-color:var(--ws-accent)}
.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) button[aria-disabled=true]{color:var(--ws-muted);border-style:dashed;cursor:default}
.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) ::placeholder{color:var(--ws-muted)}
.ws-editor :where(.ws-bar,.ws-tabs,.ws-notice,.ws-text,.ws-form,.ws-problems) :focus-visible{outline:2px solid var(--theme-focus,var(--ws-accent));outline-offset:1px}
.ws-tabs button{flex:1}
.ws-tabs [aria-selected=true]{border-color:var(--ws-accent);box-shadow:inset 0 -3px var(--ws-accent)}
.ws-panels{display:grid;gap:.75rem;grid-template-columns:minmax(0,1fr)}
.ws-panel{min-width:0;max-height:75vh;overflow:auto;border:1px solid var(--ws-line);border-radius:var(--ws-corner);background:var(--ws-surface)}
.ws-code{display:grid;background:var(--ws-paper)}
.ws-shade,.ws-source{grid-area:1/1;margin:0;border:0;padding:.6rem .6rem .6rem 3.4rem;font:13px/1.6 var(--theme-font-code,ui-monospace,Consolas,monospace);white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2;letter-spacing:0;min-width:0}
.ws-shade{counter-reset:ws;overflow:hidden}
.ws-line{position:relative;min-height:1.6em;counter-increment:ws}
.ws-line::before{content:counter(ws);position:absolute;left:-3.4rem;width:2.6rem;text-align:right;color:var(--ws-muted)}
.ws-line[data-level]{background:var(--ws-bad-tint)}
.ws-line[data-level=warning]{background:var(--ws-warn-tint)}
.ws-line[data-level]::before{content:"● " counter(ws);color:var(--ws-bad)}
.ws-line[data-level=warning]::before{color:var(--ws-warn)}
.ws-line[data-note]::after{content:attr(data-note);position:absolute;margin-left:1.5em;white-space:nowrap;color:var(--ws-bad);font-style:italic;pointer-events:none}
.ws-line[data-level=warning]::after{color:var(--ws-warn)}
.ws-source{width:100%;height:100%;resize:none;overflow:hidden;background:transparent;color:transparent;caret-color:var(--ws-ink);outline-offset:-2px!important}
.ws-head{color:var(--ws-second);font-weight:700}
.ws-key{color:var(--ws-accent)}
.ws-sign{color:var(--ws-muted)}
.ws-remark,.ws-fence{color:var(--ws-muted);font-style:italic}
.ws-hint{margin:0;padding:.4rem .6rem;color:var(--ws-muted);font-size:.8rem}
.ws-form{padding:.75rem}
.ws-section{margin:0 0 .6rem;margin-left:calc(var(--depth,0)*.8rem)}
details.ws-section{border:1px solid var(--ws-line);border-radius:var(--ws-corner);background:var(--ws-paper);padding:0 .7rem}
.ws-section summary{cursor:pointer;padding:.55rem 0;font-weight:700;color:var(--ws-second)}
.ws-field{display:grid;grid-template-columns:minmax(0,9rem) minmax(0,1fr) auto;gap:.15rem .6rem;align-items:center;margin-bottom:.55rem}
.ws-field label{overflow-wrap:anywhere}
.ws-field label::first-letter,.ws-section summary::first-letter{text-transform:uppercase}
.ws-field>:is(input,select,textarea){grid-column:2;width:100%}
.ws-field input[type=color]{grid-column:3;width:3rem;padding:.15rem}
.ws-field small,.ws-field span{grid-column:2/-1;font-size:.8rem;color:var(--ws-muted)}
.ws-field:has(textarea){grid-template-columns:minmax(0,1fr)}
.ws-field:has(textarea)>*{grid-column:1}
.ws-editor .ws-field .ws-code-field{font-family:var(--theme-font-code,ui-monospace,Consolas,monospace)}
.ws-editor .ws-field span.ws-error,.ws-error{color:var(--ws-bad)}
.ws-editor .ws-field span.ws-warning{color:var(--ws-warn)}
.ws-editor .ws-add{margin:0 .4rem .6rem 0;max-width:100%}
.ws-editor .ws-remove{display:block;margin:0 0 .6rem auto;font-size:.85rem;color:var(--ws-muted)}
.ws-preview{padding:.75rem}
.ws-place>img,.ws-place>svg{max-width:100%;height:auto;display:block}
.ws-problems{margin-top:.6rem}
.ws-problems h2{font-size:.9rem;margin:0 0 .3rem}
.ws-problems ul{list-style:none;margin:0;padding:0;max-height:9.5rem;overflow:auto}
.ws-problems li{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:.3rem}
.ws-problems li button:first-child{flex:1 1 14rem;text-align:start;border-left:4px solid var(--ws-bad)}
.ws-problems li[data-level=warning] button:first-child{border-left-color:var(--ws-warn)}
@container (max-width:699px){.ws-editor[data-tab=text] .ws-panel:not([data-panel=text]),.ws-editor[data-tab=form] .ws-panel:not([data-panel=form]),.ws-editor[data-tab=preview] .ws-panel:not([data-panel=preview]){display:none}.ws-field{grid-template-columns:minmax(0,1fr) auto}.ws-field>*{grid-column:1/-1}.ws-field>:is(input,select,textarea){grid-column:1}.ws-field input[type=color]{grid-column:2}.ws-section{margin-left:0}.ws-editor .ws-field small,.ws-editor .ws-field span{grid-column:1/-1}}
@container (min-width:700px){.ws-tabs{display:none}.ws-panels{grid-template-columns:repeat(2,minmax(0,1fr))}.ws-panel{height:75vh}.ws-panel[data-panel=preview]{grid-column:1/-1;height:auto}}
@container (min-width:1100px){.ws-panels{grid-template-columns:minmax(0,1fr) minmax(0,.9fr)}.ws-panels[data-preview]{grid-template-columns:minmax(0,1fr) minmax(0,.9fr) minmax(0,1.3fr)}.ws-panel[data-panel=preview]{grid-column:auto;height:75vh}}
`;
