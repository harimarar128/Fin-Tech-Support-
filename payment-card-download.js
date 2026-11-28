(() => {
  "use strict";

  const button = document.getElementById("saveQrBtn");
  if (!button) return;

  button.addEventListener("click", async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();

    const card = document.getElementById("paymentCard");
    if (!card || typeof html2canvas === "undefined") return;

    try {
      const canvas = await html2canvas(card, {
        backgroundColor: "#FFFFFF",
        scale: 3,
        useCORS: true,
        logging: false,
        ignoreElements: (element) => element === button
      });

      const orderId = (document.getElementById("displayOrderId")?.textContent || "payment")
        .replace(/[^a-zA-Z0-9_-]/g, "") || "payment";
      const link = document.createElement("a");
      link.download = `FinTech_${orderId}_Payment-Card.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (error) {
      console.error("Unable to download payment card:", error);
    }
  }, true);
})();
