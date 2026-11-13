import { CharacterIllustration, characterCatalog, familyCharacterIds, kindergartenCharacterIds } from '@/components/characters';

export function PeopleLibrary({ group }: { group: 'family' | 'kindergarten' }): React.JSX.Element {
 const family = group === 'family';
 const ids = family ? familyCharacterIds : kindergartenCharacterIds;
 const mother = characterCatalog.characters['parent-mother'];
 return <section id={group} aria-labelledby={`${group}-library-title`} className="my-8 scroll-mt-6">
  <h2 id={`${group}-library-title`} className="text-2xl font-bold mb-3">{family ? '家庭成员' : '幼儿园角色'}</h2>
  <p className="mb-6">{family ? '信息按你的描述保留，人物外观是可调整的漫画草稿。' : '先准备两位同伴和一位老师的漫画草稿，具体资料待补充；当前造型可后续调整。'}</p>
  <div className="grid gap-6 sm:grid-cols-2">
   {family && <figure className="rounded-3xl bg-white p-4 shadow-sm">
    <CharacterIllustration characterId="parent-mother" className="w-full h-auto rounded-2xl" />
    <figcaption className="p-3"><h3 className="text-xl font-bold">{mother.name}</h3><p className="mt-2">沿用已有妈妈形象。</p><details className="mt-2"><summary className="min-h-12 cursor-pointer py-3">外观草稿</summary><ul className="list-disc pl-6">{mother.traits.map(trait => <li key={trait}>{trait}</li>)}</ul></details></figcaption>
   </figure>}
   {ids.map(characterId => {
    const person = characterCatalog.characters[characterId];
    return <figure key={characterId} className="rounded-3xl bg-white p-4 shadow-sm">
     <CharacterIllustration characterId={characterId} className="w-full h-auto rounded-2xl" />
     <figcaption className="p-3"><h3 className="text-xl font-bold">{person.name}</h3>
      {person.detailsStatus === 'pending' ? <p className="mt-2">资料待补充：姓名、年龄、班级及其他具体信息。</p> : <ul className="list-disc pl-6 mt-2">{person.facts.map(fact => <li key={fact}>{fact}</li>)}</ul>}
      <details className="mt-2"><summary className="min-h-12 cursor-pointer py-3">外观草稿</summary><ul className="list-disc pl-6">{person.visualNotes.map(note => <li key={note}>{note}</li>)}</ul></details>
     </figcaption>
    </figure>;
   })}
  </div>
 </section>;
}
