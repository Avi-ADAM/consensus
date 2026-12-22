/**
 * Worked examples: a dispute, the opinions, what stood behind them, and the
 * agreement everyone joined without giving up what matters to them.
 *
 * They grew out of the simulations in scripts/sim. The people are fictional.
 * The texts are in Hebrew only for now; the page around them is translated.
 */

export interface Need {
	/** Unique within the example; clauses refer to it. */
	id: string;
	/** Short form, shown next to the clause that meets it. */
	short: string;
}

export interface Person {
	name: string;
	/** A colour name from discussion/design.ts. */
	color: string;
	opinion: string;
	/** What stands behind the opinion, in full. */
	matters: string;
	doesNotMind: string;
	needs: Need[];
}

export interface AgreedClause {
	text: string;
	/** Ids of the needs this clause meets. */
	meets: string[];
}

export interface Example {
	id: string;
	title: string;
	hook: string;
	people: Person[];
	/** What splitting the difference would look like, and what it costs. */
	compromise: { text: string; cost: string };
	/** The detail that turned the dispute around. */
	turn: string;
	/** A detail that came up only once someone saw a first proposal. */
	missing?: { who: string; text: string };
	agreement: AgreedClause[];
	/** What still has to be checked outside the discussion. */
	toCheck: string[];
}

export const EXAMPLES: Example[] = [
	{
		id: 'heating',
		title: 'חימום בדירה המשותפת',
		hook: '24 מעלות כל הלילה, או לכבות?',
		people: [
			{
				name: 'נועה',
				color: 'rose',
				opinion: 'שהחימום יעבוד כל הלילה על 24 מעלות. קפוא אצלי בחדר ואני לא ישנה.',
				matters: 'לישון בלי לקפוא, ובלי לבקש רשות בכל פעם. החדר שלה צפוני והחלון לא נסגר עד הסוף.',
				doesNotMind: 'כמה חם בסלון או אצל איתי. על חימום שרק היא משתמשת בו היא תשלם לבד.',
				needs: [
					{ id: 'noa-sleep', short: 'לישון בלי לקפוא' },
					{ id: 'noa-free', short: 'בלי לבקש רשות' }
				]
			},
			{
				name: 'איתי',
				color: 'sky',
				opinion: 'לכבות את החימום בלילה. החשבון קפץ ב-400 שקל, ואני מתעורר עם כאב ראש.',
				matters: 'לישון בחדר קריר, ולשלם על חימום עד 250 שקל בחודש.',
				doesNotMind: 'מה נועה עושה בחדר שלה, כל עוד זה לא על החשבון שלו.',
				needs: [
					{ id: 'itai-cool', short: 'חדר קריר' },
					{ id: 'itai-bill', short: 'עד 250 שקל בחודש' }
				]
			}
		],
		compromise: {
			text: '22 מעלות עד שתיים בלילה, ואחר כך 18.',
			cost: 'איתי נרדם בחדר חם, ונועה קופאת משתיים והלאה. שניהם ויתרו, ושניהם ישנים רע.'
		},
		turn: 'הוויכוח היה על ההסקה של כל הדירה. אבל נועה צריכה חדר אחד חם, ואיתי צריך חדר אחר קריר.',
		agreement: [
			{ text: 'בלילה ההסקה המרכזית כבויה.', meets: ['itai-cool', 'itai-bill'] },
			{
				text: 'בחדר של נועה יש תנור חשמלי, והיא מפעילה אותו מתי שהיא רוצה.',
				meets: ['noa-sleep', 'noa-free']
			},
			{
				text: 'נועה משלמת על התנור ועל החשמל שלו, לפי מד צריכה שמחברים לשקע.',
				meets: ['itai-bill']
			}
		],
		toCheck: ['שהתנור בטוח לשימוש בזמן שינה.', 'אם בעל הדירה מוכן לאטום את החלון.']
	},
	{
		id: 'partner',
		title: 'בן הזוג שישן אצלנו',
		hook: 'שלוש שותפות משלמות, ארבעה אנשים גרים.',
		people: [
			{
				name: 'מיכל',
				color: 'amber',
				opinion: 'עומר צריך לשלם שכר דירה כמו כולנו. הוא גר פה בפועל.',
				matters: 'מקלחת פנויה ומים חמים ב-6:45, ולא לשלם על החשמל והמים של עומר.',
				doesNotMind: 'שכר הדירה עצמו.',
				needs: [
					{ id: 'michal-shower', short: 'מקלחת פנויה ב-6:45' },
					{ id: 'michal-bills', short: 'לא לשלם על עומר' }
				]
			},
			{
				name: 'דנה',
				color: 'violet',
				opinion: 'לא מחלקים שכירות לפי אורחים. הוא ישן בחדר שלי, שאני משלמת עליו.',
				matters: 'לארח את בן הזוג בלי לבקש אישור על כל לילה, ולא לשלם יותר שכר דירה.',
				doesNotMind: 'שעומר ישלם חלק מהחשבונות, ומתי הוא מתקלח.',
				needs: [
					{ id: 'dana-host', short: 'לארח בלי לבקש אישור' },
					{ id: 'dana-rent', short: 'לא לשלם יותר שכר דירה' }
				]
			},
			{
				name: 'רוני',
				color: 'teal',
				opinion: 'שיבוא מקסימום פעמיים בשבוע. אין לי פרטיות בבית של עצמי.',
				matters: 'לדעת מראש מתי יש עוד מישהו בבית, ושיהיה ערב אחד בשבוע שבו הסלון רק של השותפות.',
				doesNotMind: 'כמה לילות הוא ישן שם.',
				needs: [
					{ id: 'roni-know', short: 'לדעת מראש מי בבית' },
					{ id: 'roni-evening', short: 'ערב אחד לשותפות בלבד' }
				]
			}
		],
		compromise: {
			text: 'עומר בא שלושה לילות בשבוע, ומשלם חלק משכר הדירה.',
			cost: 'דנה מוגבלת בבית שלה, מיכל עדיין מאחרת לעבודה, ורוני עדיין מופתעת במסדרון.'
		},
		turn: 'רוני דיברה על מספר הלילות, אבל מה שמפריע לה הוא ההפתעה. מיכל דיברה על שכר דירה, אבל לא הוא העיקר מבחינתה.',
		missing: {
			who: 'מיכל',
			text: 'בהצעה הראשונה לא הייתה מילה על המקלחת, כי מיכל לא סיפרה עליה. רק כשנשאלה מה עוד חסר לה, היא אמרה: "עומר תופס את המקלחת בבוקר, וכבר איחרתי פעמיים לעבודה."'
		},
		agreement: [
			{
				text: 'בימי עבודה המקלחת פנויה למיכל בין 6:30 ל-7:00.',
				meets: ['michal-shower']
			},
			{
				text: 'עומר משלם את החלק שלו בחשמל ובמים. שכר הדירה לא משתנה.',
				meets: ['michal-bills', 'dana-rent']
			},
			{
				text: 'כשעומר בדרך, דנה כותבת בקבוצה. זו הודעה, לא בקשת אישור.',
				meets: ['roni-know', 'dana-host']
			},
			{ text: 'בחמישי בערב הסלון של שלוש השותפות.', meets: ['roni-evening'] }
		],
		toCheck: ['שעומר מסכים. שני סעיפים תלויים בו, והוא לא השתתף בדיון.']
	},
	{
		id: 'wedding',
		title: 'חתונה בלי ילדים',
		hook: 'ולאחות של הכלה יש תינוק בן ארבעה חודשים.',
		people: [
			{
				name: 'תמר',
				color: 'fuchsia',
				opinion: 'אין ילדים בחתונה, בלי יוצאים מן הכלל. אם אחת מביאה, כולם יביאו.',
				matters: 'חופה שקטה, ולא להסביר להורים של 14 ילדים למה דווקא להם אסור.',
				doesNotMind: 'שהתינוק יהיה במתחם, כל עוד הוא לא באולם.',
				needs: [
					{ id: 'tamar-quiet', short: 'חופה שקטה' },
					{ id: 'tamar-rule', short: 'כלל אחד לכולם' }
				]
			},
			{
				name: 'יעל',
				color: 'emerald',
				opinion: 'או שהתינוק בא איתי או שאני לא באה.',
				matters: 'להניק כל שלוש שעות, כי הוא לא לוקח בקבוק. ולעמוד ליד אחותה בחופה.',
				doesNotMind: 'שהתינוק יהיה מחוץ לאולם, ושמישהו אחר יחזיק אותו בזמן החופה.',
				needs: [
					{ id: 'yael-feed', short: 'להניק לאורך הערב' },
					{ id: 'yael-chuppah', short: 'לעמוד ליד אחותה' }
				]
			}
		],
		compromise: {
			text: 'אין ילדים, חוץ מהתינוק של יעל.',
			cost: 'תמר צריכה להסביר את היוצא מן הכלל לכל המשפחה, ולאף אחד אין תשובה מי מחזיק את התינוק בזמן החופה.'
		},
		turn: 'תמר לא מתנגדת לתינוק. היא צריכה שקט וכלל אחד לכולם. יעל לא צריכה אותו באולם. היא צריכה אותו קרוב.',
		agreement: [
			{
				text: 'הכלל אחד לכולם: אין ילדים באולם.',
				meets: ['tamar-rule', 'tamar-quiet']
			},
			{
				text: 'התינוק נמצא בחדר צמוד לאולם, עם מישהי שיעל סומכת עליה.',
				meets: ['yael-feed', 'tamar-quiet']
			},
			{
				text: 'יעל יוצאת להניק כשצריך, ופעם אחת ממש לפני החופה.',
				meets: ['yael-feed']
			},
			{ text: 'בזמן החופה יעל עומדת ליד תמר.', meets: ['yael-chuppah'] }
		],
		toCheck: ['שיש באולם חדר שקט צמוד.', 'מי שומרת על התינוק, ומי משלם לה.']
	},
	{
		id: 'house',
		title: 'הבית של אמא',
		hook: 'אח אחד רוצה למכור, אחות אחת בשום אופן לא.',
		people: [
			{
				name: 'אבי',
				color: 'sky',
				opinion: 'למכור עכשיו ולחלק בשלושה. הבית עומד ריק שנתיים.',
				matters: '300 אלף שקל עד יוני, כדי לסגור חוב.',
				doesNotMind: 'אם הבית נמכר או נשאר, ומי הבעלים אחר כך.',
				needs: [{ id: 'avi-money', short: '300 אלף שקל עד יוני' }]
			},
			{
				name: 'רותי',
				color: 'rose',
				opinion: 'לא מוכרים את הבית של אמא. ברגע שמוכרים אין דרך חזרה.',
				matters: 'שהבית יישאר במשפחה, שיהיה איפה להיפגש בחגים, ושלא יחליטו בלעדיה.',
				doesNotMind: 'שיגרו שם שוכרים ברוב השנה, ושהיא תתחייב לתשלום חודשי.',
				needs: [
					{ id: 'ruti-family', short: 'הבית נשאר במשפחה' },
					{ id: 'ruti-holidays', short: 'להיפגש שם בחגים' },
					{ id: 'ruti-say', short: 'לא מחליטים בלעדיה' }
				]
			},
			{
				name: 'שמעון',
				color: 'lime',
				opinion: 'להשכיר ולחלק את השכירות. נכס טוב לא מוכרים.',
				matters: 'לא להיות זה שמתחזק את הבית. שנתיים הוא עושה את זה לבד. ורצוי שתהיה הכנסה.',
				doesNotMind: 'שאבי יוצא מהבעלות.',
				needs: [
					{ id: 'shimon-care', short: 'לא לתחזק לבד' },
					{ id: 'shimon-income', short: 'הכנסה מהבית' }
				]
			}
		],
		compromise: {
			text: 'מוכרים חצי מהבית, והחצי השני נשאר במשפחה.',
			cost: 'לרותי יש זרים בבית של אמא, אבי לא יודע כמה יקבל ומתי, ושמעון עדיין נוסע לתקן נזילות.'
		},
		turn: 'אבי לא צריך שהבית יימכר. הוא צריך 300 אלף שקל עד יוני. רותי לא צריכה בית ריק. היא צריכה שהוא יישאר במשפחה.',
		missing: {
			who: 'אבי',
			text: 'ההצעה הראשונה הייתה לשלם לאבי מהשכירות. הוא אמר: "משכירות לא יגיעו 300 אלף עד יוני." אז רותי ושמעון הציעו לקנות את החלק שלו.'
		},
		agreement: [
			{
				text: 'רותי ושמעון קונים את החלק של אבי בעזרת משכנתא. אבי מקבל 300 אלף שקל עד יוני, ואת היתרה בתשלומים.',
				meets: ['avi-money', 'ruti-family']
			},
			{
				text: 'הבית מושכר ברוב השנה. השכירות מחזירה את המשכנתא, ומה שנשאר מתחלק בין רותי לשמעון.',
				meets: ['shimon-income']
			},
			{
				text: 'חברת ניהול אחראית על התחזוקה, ומקבלת תשלום מהשכירות.',
				meets: ['shimon-care']
			},
			{ text: 'בחוזה השכירות החגים שמורים למשפחה.', meets: ['ruti-holidays'] },
			{ text: 'כל החלטה על הבית מתקבלת רק כשרותי ושמעון מסכימים.', meets: ['ruti-say'] }
		],
		toCheck: [
			'כמה שווה החלק של אבי, לפי שמאי.',
			'שהבנק מאשר את המשכנתא לפני יוני.',
			'שהשכירות מספיקה להחזר ולחברת הניהול.'
		]
	},
	{
		id: 'court',
		title: 'מגרש הכדורסל בשכונה',
		hook: 'לסגור בשבע, לפתוח עד אחת-עשרה, או להעביר?',
		people: [
			{
				name: 'יוסי',
				color: 'indigo',
				opinion: 'לסגור את המגרש ב-19:00. כל ערב רעש מתחת לחלון.',
				matters: 'שקט בחדר השינה מ-20:30. הוא קם לעבודה ב-4:30.',
				doesNotMind: 'עד מתי המגרש פתוח, אם הוא לא שומע.',
				needs: [{ id: 'yossi-quiet', short: 'שקט מ-20:30' }]
			},
			{
				name: 'עידו',
				color: 'amber',
				opinion: 'מגרש פתוח עד 23:00. זה המקום היחיד שיש לנו בשכונה.',
				matters: 'מקום להיפגש בו גם אחרי תשע בערב. בקיץ חם מדי לפני כן.',
				doesNotMind: 'מוזיקה, ואם אחרי תשע משחקים או רק יושבים.',
				needs: [{ id: 'ido-place', short: 'מקום להיפגש בערב' }]
			},
			{
				name: 'סיגל',
				color: 'emerald',
				opinion: 'להעביר את המגרש. הילדים שלי לא צריכים להסתובב שם בחושך.',
				matters: 'שהילדים לא יהיו שם בחושך, ושיהיה מבוגר בסביבה.',
				doesNotMind: 'איפה המגרש נמצא, אם הוא מואר.',
				needs: [
					{ id: 'sigal-light', short: 'לא בחושך' },
					{ id: 'sigal-adult', short: 'מבוגר בסביבה' }
				]
			},
			{
				name: 'אורית, ועד השכונה',
				color: 'teal',
				opinion: 'להשאיר כמו שזה. אין לנו תקציב לפרויקטים.',
				matters: 'לא לעבור 20 אלף שקל השנה, ושהתלונות ייפסקו.',
				doesNotMind: 'שעות הפעילות.',
				needs: [
					{ id: 'orit-budget', short: 'עד 20 אלף שקל' },
					{ id: 'orit-calm', short: 'סוף לתלונות' }
				]
			}
		],
		compromise: {
			text: 'המגרש נסגר ב-20:30, ובסוף השבוע ב-23:00.',
			cost: 'עידו מאבד את השעות היחידות שלא חם בהן, ויוסי לא ישן בסוף השבוע.'
		},
		turn: 'ליוסי לא מפריעים האנשים. מפריע לו הכדור. ועידו סיפר שאחרי תשע הם בעיקר יושבים.',
		missing: {
			who: 'יוסי',
			text: 'בהצעה הראשונה לא היה פתרון לרעש. יוסי פירט: "מה שמעיר אותי זה הכדור שדופק מתחת לחלון. שיושבים שם ומדברים לא מפריע לי."'
		},
		agreement: [
			{ text: 'מ-20:30 לא משחקים בכדור.', meets: ['yossi-quiet', 'orit-calm'] },
			{
				text: 'המגרש נשאר פתוח עד 23:00 לשבת ולהיפגש, בלי מוזיקה.',
				meets: ['ido-place', 'yossi-quiet']
			},
			{
				text: 'הוועד מתקן את הפנסים השבורים, בתקציב של עד 20 אלף שקל.',
				meets: ['sigal-light', 'orit-budget']
			},
			{
				text: 'הורים מתחלקים בתורנות במגרש עד 20:30, ואז הילדים הקטנים הולכים הביתה.',
				meets: ['sigal-adult']
			}
		],
		toCheck: ['כמה עולה לתקן את הפנסים.', 'שיש מספיק הורים לתורנות.']
	}
];

export function findExample(id: string): Example | undefined {
	return EXAMPLES.find((e) => e.id === id);
}

/** Every need in the example with its owner, by need id. */
export function needsById(example: Example): Map<string, { person: Person; need: Need }> {
	return new Map(
		example.people.flatMap((person) =>
			person.needs.map((need) => [need.id, { person, need }] as const)
		)
	);
}

/** Needs no clause meets. An agreement without compromise leaves none. */
export function unmetNeeds(example: Example): Need[] {
	const met = new Set(example.agreement.flatMap((c) => c.meets));
	return example.people.flatMap((p) => p.needs).filter((n) => !met.has(n.id));
}
