function countMessageParts(text) {
	const messageLength = text.length;
	// الحد الأقصى للطول في رسالة واحدة للعربية هو 70 حرف
	if (messageLength <= 70) {
		return 1;
	}
	// طول كل جزء في الرسائل المجمعة هو 67 حرف
	return Math.ceil(messageLength / 67);
}
module.exports = countMessageParts;
