// Shared by the explicit, offline editorial commands only.
export async function ask(instructions,data,schema){
 const response=await fetch('https://api.openai.com/v1/responses',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},
  body:JSON.stringify({model:'gpt-5.4-mini-2026-03-17',store:false,instructions,input:JSON.stringify(data),
   text:{format:{type:'json_schema',name:'editorial_review',strict:true,schema}},max_output_tokens:1300})
 })
 if(!response.ok)throw Error('Editorial API HTTP '+response.status)
 const body=await response.json()
 if(body.status!=='completed')throw Error('Incomplete draft')
 const part=body.output.find(o=>o.type==='message')?.content[0]
 if(part?.type!=='output_text')throw Error('No draft')
 return JSON.parse(part.text)
}
