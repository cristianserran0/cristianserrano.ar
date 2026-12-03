/* A case study's reading time, from the words in its content at 150 a
   minute. Quotes (a recommendation, a testimonial) are left out: they are
   extra reading, not the story. */
document.addEventListener("DOMContentLoaded", function () {
	const content = document.getElementById('content').cloneNode(true);
	content.querySelectorAll('blockquote').forEach(function (q) { q.remove(); });

	const wordCount = content.textContent.split(/\s+/).filter(Boolean).length;

	const wordsPerMinute = 150;
	const readingTime = Math.ceil(wordCount / wordsPerMinute);

	document.getElementById('reading-time').textContent = readingTime;
});
