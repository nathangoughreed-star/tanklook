# Did the workflow start the right reviews by itself? Three cases, 2026-12-15

Nathan, 12-15: "The three review-routing outcomes are useful dogfooding evidence. Record them, but do not initiate another SWP development program." He deliberately did not use `cgr`. Evidence only; no change is proposed. Times are UTC, from the review log and the C42 chat.

| Work | What happened | Outcome |
|---|---|---|
| R391 accounting | Plan review chosen and prepared (21:11) before anything was built; the build waited | Worked. The review found five material points |
| R387 room look | Investigation route recorded and announced at 19:05, before work began ("ChatGPT should review the measured results before any default changes"); automatic result review announced 19:53. Results were shown at 21:04 with only "ChatGPT hasn't reviewed it yet". After his yes to the look, the lane was told at 21:09 to make it the default, with the review planned for after it was live. Corrected, and the result route logged, at about 21:20, after he asked | Started right, lost at the checkpoint. Nothing had shipped |
| R386 locks | Design shown and "should I build it?" asked at 21:11, and again twice, with no route. Plan review chosen and prepared at 21:20, after he asked | Missed. The review then found five material points, four of them high |

What the cases share: the route held where it was decided at the moment of proposing. It was lost where a lane's result came in and went straight to a question for Nathan. His approval of a look was also read as clearance to ship.
