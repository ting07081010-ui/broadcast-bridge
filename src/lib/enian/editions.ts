import type { Episode } from "./episodes.functions.ts";
import type { TopicSlug } from "../blog/types.ts";
import { tagsFor } from "./listening.ts";
import peaks from "./peaks.json" with { type: "json" };

type PickNote = { id: string; topic: TopicSlug; title: string; note: string };
export const picks: PickNote[] = [
  {
    id: "359b8b5d-2223-47c5-8747-5c6752d2f71d",
    topic: "mood",
    title: "躺下來，腦袋還在加班？",
    note: "燈關了，會議裡說錯的那句話卻一直重播。從《想不停自救指南》認識反芻思考，陪自己慢慢收工。",
  },
  {
    id: "64acdf4b-b316-40a1-8c4b-1c9a99a7a1d6",
    topic: "body",
    title: "今晚，從哪件小事開始好好睡？",
    note: "一整天的節奏也會影響睡意。從晚餐時間到睡前放鬆，挑一個適合自己生活的習慣。",
  },
  {
    id: "2939b2a8-f570-411e-a04a-f3dfa90ef1b6",
    topic: "spirit",
    title: "翻開聖經，找不到標準答案時",
    note: "如果你也曾帶著人生難題翻找經文，試試跟著大 E 讀一遍故事，想想自己正走到哪一幕。",
  },
  {
    id: "29647324-086a-40d1-9a12-7da68420d889",
    topic: "family",
    title: "為什麼越親近，越容易吵架？",
    note: "一句隨口的回答，一次落空的期待。聽夫妻倆聊聊，那些我們以為對方早就知道的小事。",
  },
  {
    id: "1f8a7a05-b29b-4c7b-946a-cc6faaf7006b",
    topic: "work",
    title: "已經投入這麼多，還能放手嗎？",
    note: "手上的計畫進退兩難時，聽聽《棄局反勝的降伏論》怎麼談沉沒成本，重新衡量下一步。",
  },
  {
    id: "8c5f38cf-8429-419d-9cd2-448fcf23cbcb",
    topic: "society",
    title: "隨時在線，為什麼還是孤單？",
    note: "訊息回了一整天，卻想不起和誰好好說過話。從《孤獨世紀》看看我們和彼此的距離。",
  },
];
export type Selection = PickNote & { episode: Episode };
export function choosePicks(episodes: Episode[]): Selection[] {
  const available = new Map(episodes.slice(1).map((e) => [e.id, e]));
  return picks.flatMap((pick) => {
    const episode = available.get(pick.id);
    return episode ? [{ ...pick, episode }] : [];
  });
}
export function coverTopic(e: Episode) {
  return (
    picks.find((p) => p.id === e.id)?.topic ??
    tagsFor(e.title.slice(0, 4))[0] ??
    tagsFor(e.title + " " + (e.keywords || ""))[0]
  );
}
export function waveformFor(e: Episode) {
  const track = peaks[e.id as keyof typeof peaks];
  return track && e.durationSec && Math.abs(track.seconds - e.durationSec) <= 2
    ? track.bars
    : undefined;
}

// Editorial navigation, approximate times checked against the corresponding audio.
export const chapters: Record<string, [number, string][]> = {
  "8c5f38cf-8429-419d-9cd2-448fcf23cbcb": [
    [0, "隨時在線，卻感到孤單"],
    [215, "孤獨和獨處有什麼不同？"],
    [395, "誰製造了孤獨？"],
    [536, "重新建立連結"],
    [766, "從創世記談人的需要"],
    [989, "從每天一次的互動開始"],
  ],
  "29647324-086a-40d1-9a12-7da68420d889": [
    [0, "向另一半開口求助的時候"],
    [561, "夫妻默契考驗：猜猜對方在想什麼"],
    [787, "和彼此的家人相處，何時想按暫停？"],
    [1149, "孩子在外面挨罵，回家先說哪一句？"],
    [1496, "家庭儀式與假期安排"],
  ],
  "2939b2a8-f570-411e-a04a-f3dfa90ef1b6": [
    [0, "聖經是人生操作手冊嗎？"],
    [155, "聖經的權威從哪裡來"],
    [237, "五幕劇中的角色"],
    [357, "在群體中一起讀經"],
    [627, "把經文帶進生活的練習"],
  ],
  "c1a610ef-666c-499d-aad9-a5c725caf37b": [
    [0, "當群組傳來一張照片"],
    [307, "拆開圖片、圖說和轉傳者的判斷"],
    [643, "回頭找原始出處"],
    [982, "核對時間、地點與上下文"],
    [1329, "找不到來源時怎麼辦"],
    [1503, "已經轉傳了，如何更正？"],
    [1727, "轉傳前的查核重點"],
  ],
  "359b8b5d-2223-47c5-8747-5c6752d2f71d": [
    [0, "躺下來，腦袋卻停不下來"],
    [121, "認識大腦的預設模式"],
    [245, "別用思考來阻止思考"],
    [298, "大 E 的碎念時間"],
    [546, "把注意力帶回當下的三個動作"],
  ],
  "64acdf4b-b316-40a1-8c4b-1c9a99a7a1d6": [
    [0, "好好休息，從哪裡開始？"],
    [64, "飲食時間與睡意"],
    [127, "漸進式肌肉放鬆"],
    [177, "睡眠監測與數據"],
    [238, "整理睡前的思緒"],
    [340, "晨間陽光與生理時鐘"],
    [374, "回顧六週的睡眠主題"],
  ],
  "1f8a7a05-b29b-4c7b-946a-cc6faaf7006b": [
    [0, "堅持與放手的兩難"],
    [143, "沉沒成本如何影響選擇"],
    [273, "整理手上的待辦事項"],
    [324, "留意自己習慣說的話"],
    [590, "列出清單，決定哪些事不做"],
  ],
};
export function guideFor(e: Episode) {
  return waveformFor(e) && e.audioUrl?.startsWith("https://") ? chapters[e.id] : undefined;
}

export function splitTitle(title: string) {
  const parts = title.match(/^(.{2,26}?(?:說書會|特別篇))\s*[-：:]\s*(.+)$/u);
  return parts ? { series: parts[1], title: parts[2] } : { series: "", title };
}

export function chapterAt(items: [number, string][], time?: number) {
  if (time === undefined || !Number.isFinite(time)) return -1;
  for (let i = items.length - 1; i >= 0; i--) {
    if (time >= items[i][0]) return i;
  }
  return -1;
}
