(() => {
  "use strict";

  const button = document.getElementById("saveQrBtn");
  if (!button) return;

  button.addEventListener("click", async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();

    const card = document.getElementById("paymentCard");
    if (!card || typeof html2canvas === "undefined") return;

    const orderId = (document.getElementById("displayOrderId")?.textContent || "payment")
      .replace(/[^a-zA-Z0-9_-]/g, "") || "payment";
    const fileName = `FinTech_${orderId}_Payment-Card.png`;

    try {
      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all(Array.from(card.querySelectorAll("img")).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        });
      }));

      const canvas = await html2canvas(card, {
        backgroundColor: "#FFFFFF",
        scale: Math.max(2, Math.min(3, window.devicePixelRatio || 2)),
        useCORS: true,
        allowTaint: false,
        logging: false,
        ignoreElements: (element) => element === button
      });

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not create payment card image")), "image/png");
      });
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: "Fin Tech Support LLP — Payment Card",
            text: `Payment details for order ${orderId}`
          });
          return;
        } catch (shareError) {
          if (shareError?.name === "AbortError") return;
        }
      }

      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
    } catch (error) {
      console.error("Unable to share payment card:", error);
      window.alert("The payment card could not be prepared. Please try again.");
    }
  }, true);
})();
