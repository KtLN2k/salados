import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
export function dbForPreview(){
 const db=new DatabaseSync(':memory:')
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())
  db.exec(readFileSync('drizzle/'+file,'utf8'))
 return {
  async batch(statements){
   db.exec('BEGIN IMMEDIATE')
   try{
    const result=statements.map(q=>q.run())
    db.exec('COMMIT')
    return result
   }catch(e){db.exec('ROLLBACK');throw e}
  },
  prepare(sql){return {bind(...args){
   const stmt=db.prepare(sql)
   return {first(){return stmt.get(...args)},all(){return {results:stmt.all(...args)}},run(){return {meta:stmt.run(...args)}}}
  }}}
 }
}
