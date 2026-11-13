import { CharacterIllustration, characterCatalog } from '@/components/characters';

const animalIds = ['animal-cat', 'animal-dog', 'animal-rabbit'] as const;
export function AnimalLibrary(): React.JSX.Element {
 return <section id="animals" aria-labelledby="animal-library-title" className="my-8 scroll-mt-6">
  <h2 id="animal-library-title" className="text-2xl font-bold mb-3">动物角色</h2>
  <p className="mb-6">小猫、小狗和小兔沿用训练中的漫画形象，保持毛色、耳朵和画风一致。</p>
  <div className="grid gap-6 sm:grid-cols-2">
   {animalIds.map(characterId => {
    const animal = characterCatalog.characters[characterId];
    return <figure key={characterId} className="rounded-3xl bg-white p-4 shadow-sm">
     <CharacterIllustration characterId={characterId} className="w-full h-auto rounded-2xl" />
     <figcaption className="p-3"><h3 className="text-xl font-bold">{animal.name}</h3><ul className="list-disc pl-6 mt-2">{animal.traits.map(trait => <li key={trait}>{trait}</li>)}</ul></figcaption>
    </figure>;
   })}
   <figure className="rounded-3xl bg-white p-4 shadow-sm">
    <CharacterIllustration characterId="animal-cat" pose="sleeping" className="w-full h-auto rounded-2xl" />
    <figcaption className="p-3"><h3 className="text-xl font-bold">小猫 · 睡觉</h3><p className="mt-2">橘色小猫蜷在浅蓝色沙发上睡觉，复用“说一说”的看图表达场景。</p></figcaption>
   </figure>
  </div>
  <p className="mt-4">当前动物插画供草稿演示使用。这里的小兔是课程动物；吉祥物“小兔芽芽”另按角色规范维护。</p>
 </section>;
}
