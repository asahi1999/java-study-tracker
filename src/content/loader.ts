// 教材の JSON（content-build の出力 src/content/generated/）を読む（設計書 2-1）。
// course.json は最初から、章ごとの chNN.json は開いたときに読み込む
import type {
  GeneratedChapterContent,
  GeneratedCourse,
  GeneratedProjects,
  ProjectContent,
  StepContent,
} from './schema';

export type ContentSource = {
  course: GeneratedCourse;
  loadChapter(chapterId: string): Promise<GeneratedChapterContent | null>;
  /** 手元課題の中身（projects.json。手元課題の画面を開くときに読む） */
  loadProjects(): Promise<GeneratedProjects>;
};

// @content-generated は vite.config.ts の別名。ふだんは src/content/generated、e2e のビルドでは
// 見本の教材の出力先（.cache/e2e-generated）を指す（src/content/generated を上書きしない。コードレビュー 1b M4）
const courseModules = import.meta.glob<GeneratedCourse>('@content-generated/course.json', {
  eager: true,
  import: 'default',
});
const chapterModules = import.meta.glob<GeneratedChapterContent>('@content-generated/ch*.json', {
  import: 'default',
});

const projectModules = import.meta.glob<GeneratedProjects>('@content-generated/projects.json', {
  import: 'default',
});

const EMPTY_COURSE: GeneratedCourse = {
  version: '0',
  chapters: [],
  projects: [],
  concepts: [],
  errors: [],
  gifts: [],
};

export function createGeneratedContent(): ContentSource {
  // glob のキーはファイルの場所で決まるので、ファイル名で引く
  const byName = <T>(modules: Record<string, T>, name: string): T | undefined =>
    Object.entries(modules).find(([key]) => key.endsWith(`/${name}`))?.[1];
  const course = byName(courseModules, 'course.json') ?? EMPTY_COURSE;
  return {
    course,
    async loadChapter(chapterId) {
      const load = byName(chapterModules, `${chapterId}.json`);
      return load ? load() : null;
    },
    async loadProjects() {
      const load = byName(projectModules, 'projects.json');
      return load ? load() : { projects: [] };
    },
  };
}

/** 'ch02.torch-row' → 'ch02' */
export function chapterIdOfStep(stepId: string): string {
  return stepId.split('.')[0] ?? '';
}

export async function loadStep(
  content: ContentSource,
  stepId: string,
): Promise<StepContent | null> {
  const chapter = await content.loadChapter(chapterIdOfStep(stepId));
  return chapter?.steps.find((s) => s.id === stepId) ?? null;
}

export async function loadProject(
  content: ContentSource,
  projectId: string,
): Promise<ProjectContent | null> {
  const { projects } = await content.loadProjects();
  return projects.find((p) => p.id === projectId) ?? null;
}
