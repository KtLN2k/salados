// Shared by the explicit, offline editorial commands only.
// EDITOR_MODEL and EDITOR_EFFORT choose a stronger model for offline work,
// where there is no 25-second deadline.
const model=/^[a-z0-9][a-z0-9.:_-]{2,63}$/i.test(process.env.EDITOR_MODEL||'')?process.env.EDITOR_MODEL:'gpt-5.4-mini-2026-03-17'
const effort=['none','minimal','low','medium','high'].includes(process.env.EDITOR_EFFORT)?process.env.EDITOR_EFFORT:undefined
export async function ask(instructions,data,schema,{maxTokens=1300,timeout=30000}={}){
 const response=await fetch('https://api.openai.com/v1/responses',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(timeout),
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},
  body:JSON.stringify({model,store:false,instructions,input:JSON.stringify(data),...(effort?{reasoning:{effort}}:{}),
   text:{format:{type:'json_schema',name:'editorial_review',strict:true,schema}},max_output_tokens:maxTokens})
 })
 if(!response.ok)throw Error('Editorial API HTTP '+response.status)
 const body=await response.json()
 if(body.status!=='completed')throw Error('Incomplete draft')
 const part=body.output.find(o=>o.type==='message')?.content[0]
 if(part?.type!=='output_text')throw Error('No draft')
 return JSON.parse(part.text)
}
