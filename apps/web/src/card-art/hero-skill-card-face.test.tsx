import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HeroSkillCardFace } from "./hero-skill-card-face";
it("Transform can display its playable reverse from the private print cache", () => {
  const front = renderToStaticMarkup(<HeroSkillCardFace skillId="hero_skill:core:h11:p221" />);
  const back = renderToStaticMarkup(
    <HeroSkillCardFace
      skillId="hero_skill:core:h11:p221"
      face="back"
      label="Transform to Human II"
    />,
  );
  expect(front).toContain("SKILLS_FRONT.pdf_p221.png");
  expect(back).toContain("SKILLS_BACK.pdf_p221.png");
  expect(back).toContain("Transform to Human II");
  expect(back).not.toContain("steamusercontent");
});
