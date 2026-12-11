/* A case study's reading time, from the words in its content at 150 a
   minute. Quotes (a recommendation, a testimonial) are left out: they are
   extra reading, not the story. The build writes it into the page
   (scripts/guide-index.mjs); this fills it only where that did not run
   (the dev server). */
document.addEventListener("DOMContentLoaded", function () {
	const slot = document.getElementById('reading-time');
	if (!slot || slot.textContent.trim()) return;
	const content = document.getElementById('content').cloneNode(true);
	content.querySelectorAll('blockquote').forEach(function (q) { q.remove(); });

	const wordCount = content.textContent.split(/\s+/).filter(Boolean).length;

	const wordsPerMinute = 150;
	const readingTime = Math.ceil(wordCount / wordsPerMinute);

	slot.textContent = readingTime;
});
