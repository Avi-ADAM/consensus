/**
 * A public discussion as an example: many people, no declared sides. Used by the
 * examples page and by scripts/sim/public.mjs (which is why this file is plain
 * data and imports nothing). Everyone in it is fictional.
 */
export interface Crowd {
	id: string;
	topic: string;
	/** What matters to people, by a short key. */
	needs: Record<string, string>;
	/** Who holds which needs. Only some also wrote an opinion. */
	people: Record<string, { needs: string[]; opinion?: string }>;
}

export const MIXED_CITY: Crowd = {
	id: 'city',
	topic: 'לחיות יחד בעיר מעורבת',
	needs: {
		safe: 'שהילדים שלי יהיו בטוחים ברחוב',
		self: 'להגיד מי אני בלי לפחד',
		police: 'שיבואו לעזור כשאני קורא',
		holidays: 'שיכבדו את החגים שלי',
		quiet: 'שקט בשבת בבוקר',
		prayer: 'להמשיך להתפלל כמו שהתפללו כאן תמיד',
		language: 'שירות בעירייה בשפה שלי',
		home: 'מקום לבנות בו בית לילדים שלי',
		street: 'שהשכונה תישאר כמו שאני מכיר אותה',
		work: 'שיקבלו אותי לעבודה לפי מה שאני יודע',
		pain: 'שיכירו בכאב של המשפחה שלי'
	},
	people: {
		נעמה: { needs: ['safe', 'holidays', 'quiet', 'self'], opinion: 'צריך יותר שוטרים ברחוב' },
		אליהו: { needs: ['quiet', 'street', 'holidays'] },
		חגית: { needs: ['quiet', 'street', 'safe'] },
		משה: { needs: ['quiet', 'street', 'police'] },
		ציפי: { needs: ['quiet', 'holidays', 'pain'] },
		רועי: { needs: ['street', 'safe', 'self'] },
		אסתר: { needs: ['quiet', 'holidays', 'street', 'safe'] },
		דוד: { needs: ['street', 'police', 'pain'] },
		לאה: { needs: ['quiet', 'safe', 'police'] },
		סמיר: {
			needs: ['prayer', 'language', 'home', 'safe'],
			opinion: 'אנחנו כאן, ושיפסיקו להתנהג כאילו לא'
		},
		רנא: { needs: ['language', 'home', 'work'] },
		חאלד: { needs: ['prayer', 'home', 'holidays'] },
		אמל: { needs: ['language', 'work', 'safe', 'self'] },
		יוסוף: { needs: ['prayer', 'language', 'police'] },
		מנאל: { needs: ['home', 'work', 'pain'] },
		עלי: { needs: ['prayer', 'home', 'language'] },
		נור: { needs: ['work', 'self', 'safe'] },
		פאדי: { needs: ['language', 'holidays', 'self'] }
	}
};
