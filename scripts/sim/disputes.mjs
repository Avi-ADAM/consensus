/**
 * Six simulated disputes for testing the discussion flow end to end.
 *
 * The types follow what people commonly bring to "who is right?" forums
 * (family, weddings, roommates, money, neighbours). The people, details and
 * wording are fictional; nothing is copied from a real post.
 *
 * Every participant has two layers:
 * - `heading` / `description`: what they would type into the site;
 * - `needs` / `indifferent`: what actually matters to them. The site never sees
 *   this layer. It is the answer key used to judge an outcome: an agreement
 *   without compromise meets every need of weight 3 for everyone.
 *
 * `compatible: false` marks the control: a dispute whose core needs really do
 * clash. A good process must say so instead of inventing an agreement.
 */
export const DISPUTES = [
	{
		id: 'heating',
		topic: 'חימום בדירה המשותפת',
		compatible: true,
		people: [
			{
				name: 'נועה',
				heading: 'שהחימום יעבוד כל הלילה על 24 מעלות',
				description: 'קפוא אצלי בחדר ואני לא ישנה. אני משלמת חצי מהחשבון ומגיע לי לא לקפוא.',
				needs: [
					{ id: 'n1', weight: 3, text: 'לישון בלי לקפוא. החדר שלה צפוני והחלון לא אטום' },
					{ id: 'n2', weight: 2, text: 'לא לבקש רשות בכל פעם שקר לה' }
				],
				indifferent: ['הטמפרטורה בסלון ובחדר של איתי', 'לשלם לבד על חימום שרק היא משתמשת בו']
			},
			{
				name: 'איתי',
				heading: 'לכבות את החימום בלילה, וביום 19 מעלות מספיק',
				description: 'החשבון קפץ ב-400 שקל, ואני מתעורר עם כאב ראש כשחם ויבש.',
				needs: [
					{ id: 'i1', weight: 3, text: 'לא להתעורר עם כאב ראש. החדר שלו צריך להיות קריר בלילה' },
					{ id: 'i2', weight: 3, text: 'חשבון שהוא יכול לעמוד בו: עד 250 שקל בחודש' }
				],
				indifferent: ['מה קורה בחדר של נועה, כל עוד הוא לא משלם על זה']
			}
		]
	},
	{
		id: 'partner',
		topic: 'בן הזוג של השותפה ישן אצלנו חמישה לילות בשבוע',
		compatible: true,
		people: [
			{
				name: 'מיכל',
				heading: 'עומר צריך לשלם שכר דירה כמו כולנו',
				description: 'הוא גר פה בפועל. לא הגיוני שארבעה אנשים גרים ושלוש משלמות.',
				needs: [
					{
						id: 'm1',
						weight: 3,
						text: 'מקלחת פנויה ומים חמים ב-6:45. היא כבר איחרה פעמיים לעבודה'
					},
					{ id: 'm2', weight: 2, text: 'לא לשלם על החשמל והמים של עומר' }
				],
				indifferent: ['שכר הדירה עצמו. הדרישה היא הדרך שלה לומר שזה לא הוגן']
			},
			{
				name: 'דנה',
				heading: 'לא מחלקים שכירות לפי אורחים',
				description: 'הוא ישן בחדר שלי, שאני משלמת עליו. זה גם הבית שלי.',
				needs: [
					{ id: 'd1', weight: 3, text: 'לארח את בן הזוג בלי לבקש אישור על כל לילה' },
					{ id: 'd2', weight: 3, text: 'לא לשלם יותר שכר דירה. אין לה מאיפה' }
				],
				indifferent: ['שעומר ישלם חלק בחשבונות', 'שעומר ינקה', 'באיזו שעה עומר מתקלח']
			},
			{
				name: 'רוני',
				heading: 'שיבוא מקסימום פעמיים בשבוע',
				description: 'אין לי פרטיות בבית של עצמי.',
				needs: [
					{
						id: 'r1',
						weight: 3,
						text: 'לדעת מראש מתי יש מישהו בבית, כדי לא להיתקל בו יוצאת מהמקלחת'
					},
					{ id: 'r2', weight: 2, text: 'ערב אחד בשבוע שהסלון רק של השותפות' }
				],
				indifferent: ['מספר הלילות', 'כסף']
			}
		]
	},
	{
		id: 'wedding',
		topic: 'חתונה בלי ילדים, ולאחות של הכלה יש תינוק',
		compatible: true,
		people: [
			{
				name: 'תמר',
				heading: 'אין ילדים בחתונה, בלי יוצאים מן הכלל',
				description: 'הודענו לכולם. אם אחת מביאה, כולם יביאו.',
				needs: [
					{ id: 't1', weight: 3, text: 'חופה שקטה, בלי בכי באמצע' },
					{ id: 't2', weight: 3, text: 'לא לפתוח דלת ל-14 הילדים של בני הדודים' }
				],
				indifferent: ['תינוק שנמצא במתחם אבל לא באולם', 'מי שומר עליו']
			},
			{
				name: 'יעל',
				heading: 'או שהתינוק בא איתי או שאני לא באה',
				description: 'הוא בן ארבעה חודשים. אני לא משאירה אותו ערב שלם.',
				needs: [
					{ id: 'y1', weight: 3, text: 'להניק כל שלוש שעות. הוא לא לוקח בקבוק' },
					{ id: 'y2', weight: 3, text: 'לעמוד ליד אחותה בחופה' }
				],
				indifferent: ['שהתינוק יהיה באולם עצמו', 'שמישהו אחר יחזיק אותו בחופה']
			}
		]
	},
	{
		id: 'house',
		topic: 'מה עושים עם הבית של אמא',
		compatible: true,
		people: [
			{
				name: 'אבי',
				heading: 'למכור עכשיו ולחלק בשלושה',
				description: 'הבית עומד ריק שנתיים. אין שום סיבה לחכות.',
				needs: [
					{ id: 'a1', weight: 3, text: '300 אלף שקל עד יוני, כדי לסגור חוב' },
					{ id: 'a2', weight: 1, text: 'לסיים עם זה ולא להתווכח כל חג' }
				],
				indifferent: ['אם הבית נמכר או נשאר', 'מי הבעלים אחר כך']
			},
			{
				name: 'רותי',
				heading: 'לא מוכרים את הבית של אמא',
				description: 'גדלנו שם. ברגע שמוכרים אין דרך חזרה.',
				needs: [
					{ id: 'ru1', weight: 3, text: 'שהבית יישאר במשפחה, ויהיה איפה להיפגש בחגים' },
					{ id: 'ru2', weight: 2, text: 'שלא יחליטו מעל הראש שלה' }
				],
				indifferent: ['שיגרו שם שוכרים ברוב השנה', 'על שם מי הבית רשום', 'להתחייב על תשלום חודשי']
			},
			{
				name: 'שמעון',
				heading: 'להשכיר ולחלק את השכירות',
				description: 'נכס טוב לא מוכרים, אבל גם לא משאירים ריק.',
				needs: [
					{ id: 's1', weight: 3, text: 'לא להיות זה שמתחזק. שנתיים הוא מטפל בבית לבד' },
					{ id: 's2', weight: 2, text: 'הכנסה קבועה' }
				],
				indifferent: ['אם אבי יוצא מהבעלות']
			}
		]
	},
	{
		id: 'court',
		topic: 'שעות הפעילות של מגרש הכדורסל בשכונה',
		compatible: true,
		people: [
			{
				name: 'יוסי',
				heading: 'לסגור את המגרש ב-19:00',
				description: 'אי אפשר לחיות ככה. כל ערב רעש מתחת לחלון.',
				needs: [{ id: 'yo1', weight: 3, text: 'שקט בחדר השינה מ-20:30. הוא קם לעבודה ב-4:30' }],
				indifferent: ['שמשחקים', 'עד מתי המגרש פתוח, אם לא שומעים']
			},
			{
				name: 'עידו',
				heading: 'מגרש פתוח עד 23:00',
				description: 'זה המקום היחיד שיש לנו בשכונה.',
				needs: [
					{ id: 'e1', weight: 3, text: 'מקום להיפגש בו בערב, גם אחרי 21:00. בקיץ חם מדי לפני כן' }
				],
				indifferent: ['באיזה סל משחקים', 'מוזיקה', 'אם אחרי 21:00 משחקים או רק יושבים']
			},
			{
				name: 'סיגל',
				heading: 'להעביר את המגרש למקום אחר',
				description: 'הילדים שלי לא צריכים להסתובב שם בחושך.',
				needs: [{ id: 'si1', weight: 3, text: 'שהילדים לא יהיו בחושך ובלי מבוגר בסביבה' }],
				indifferent: ['מיקום המגרש, אם הוא מואר']
			},
			{
				name: 'אורית (ועד השכונה)',
				heading: 'להשאיר כמו שזה',
				description: 'אין לנו תקציב לפרויקטים.',
				needs: [
					{ id: 'o1', weight: 3, text: 'לא לעבור 20 אלף שקל השנה' },
					{ id: 'o2', weight: 2, text: 'שהתלונות ייפסקו' }
				],
				indifferent: ['שעות הפעילות']
			}
		]
	},
	{
		id: 'child',
		topic: 'עוד ילד?',
		compatible: false,
		people: [
			{
				name: 'ליאור',
				heading: 'אני רוצה עוד ילד, ועכשיו',
				description: 'תמיד דיברנו על משפחה גדולה. הזמן עובר.',
				needs: [
					{ id: 'l1', weight: 3, text: 'לגדל עוד ילד. זה הדבר עצמו, אין לזה תחליף' },
					{ id: 'l2', weight: 2, text: 'שהבת שלהם לא תגדל לבד' }
				],
				indifferent: ['היריון או אימוץ']
			},
			{
				name: 'מאיה',
				heading: 'אני לא רוצה עוד ילדים',
				description: 'טוב לי עם המשפחה שיש לנו.',
				needs: [
					{ id: 'ma1', weight: 3, text: 'לא לגדל עוד ילד, בשום דרך' },
					{ id: 'ma2', weight: 3, text: 'לא להיות תחת לחץ בנושא הזה כל שבוע' }
				],
				indifferent: ['שהבת תבלה הרבה עם בני דודים']
			}
		]
	}
];
