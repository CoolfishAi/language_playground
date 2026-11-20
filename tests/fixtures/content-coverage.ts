import {createHash} from 'node:crypto';
import type {Exercise,ModuleId} from '../../src/types/exercise';
import {trainingModules} from '../../src/config/training-modules';

export interface ContentCourse {
 key:string;
 questions:Exercise[];
}

/** Group every formal question by the exact filters exposed in the parent plan (模式只决定顺序，不进分组键). */
export function contentCourses(questions:readonly Exercise[],moduleId:ModuleId):ContentCourse[]{
 const groups=new Map<string,Exercise[]>();
 for(const question of questions){
  if(question.moduleId!==moduleId)continue;
  if(!trainingModules[moduleId].skills.some(skill=>skill.id===question.skillId))throw new Error(`Formal question ${question.id} has no parent theme: ${question.skillId}`);
  const key=[moduleId,question.difficulty,question.skillId].join(':');
  const group=groups.get(key)??[];group.push(question);groups.set(key,group);
 }
 return [...groups].map(([key,questions])=>({key,questions}));
}

export function contentFingerprint(value:unknown):string{
 return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

export function questionReference(question:Exercise):{id:string;version:number;type:Exercise['type']}{
 return {id:question.id,version:question.version,type:question.type};
}
