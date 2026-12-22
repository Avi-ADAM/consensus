import { MIXED_CITY } from '../../src/lib/examples/crowd.ts';

/**
 * Two public discussions for testing the open flow: many people, no fixed sides,
 * and needs that really pull against each other. Everyone in them is fictional.
 *
 * `people` maps a name to the needs they hold; `opinion` is there for some only,
 * since most people in a public discussion mark and move on.
 */
export const PUBLIC_TOPICS = [
	{
		id: 'arnona',
		topic: 'הארנונה בנתניה: כמה, על מה, ומי מחליט',
		needs: {
			see: 'לדעת לאן הולך הכסף',
			ahead: 'לדעת מראש כמה אשלם',
			afford: 'תשלום שמתאים להכנסה שלי',
			clean: 'רחובות נקיים',
			light: 'רחובות מוארים בלילה',
			business: 'שהעסק הקטן שלי ישרוד',
			parking: 'חניה ליד הבית',
			kids: 'פעילות אחר הצהריים לילדים',
			fair: 'אותם כללים לכולם',
			say: 'שישאלו אותנו לפני שמחליטים',
			simple: 'הנחות בלי מסע של טפסים'
		},
		people: {
			אורנה: { needs: ['afford', 'kids', 'see', 'clean'], opinion: 'להוריד את הארנונה למשפחות' },
			ויקטור: { needs: ['afford', 'simple', 'light'] },
			שלומית: { needs: ['afford', 'kids', 'see'] },
			דניאל: { needs: ['afford', 'kids', 'ahead'] },
			סבטלנה: { needs: ['afford', 'simple', 'see'] },
			יפעת: { needs: ['afford', 'kids', 'clean'] },
			מוטי: { needs: ['afford', 'simple', 'fair'] },
			רחל: { needs: ['afford', 'kids', 'light'] },
			אנטון: { needs: ['afford', 'simple'] },
			חן: { needs: ['afford', 'kids'] },
			אבנר: { needs: ['business', 'ahead', 'see', 'fair'], opinion: 'העסקים משלמים יותר מדי' },
			לימור: { needs: ['business', 'ahead', 'parking'] },
			קובי: { needs: ['business', 'ahead', 'see'] },
			נטלי: { needs: ['business', 'ahead', 'light'] },
			'ז׳אן': { needs: ['business', 'ahead', 'say'] },
			גיא: { needs: ['parking', 'clean', 'say', 'see'], opinion: 'שיגבו כמה שצריך, אבל שיעבדו' },
			תמי: { needs: ['parking', 'clean', 'light'] },
			אלי: { needs: ['clean', 'light', 'see'] },
			מרים: { needs: ['clean', 'light', 'say'] },
			יורם: { needs: ['parking', 'clean', 'see'] },
			סיוון: { needs: ['clean', 'light', 'say', 'see'] },
			בני: { needs: ['fair', 'say', 'see'] },
			עדי: { needs: ['fair', 'say'] },
			רונן: { needs: ['fair', 'say', 'parking'] }
		}
	},
	MIXED_CITY
];
