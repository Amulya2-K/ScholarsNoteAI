import "dotenv/config";

const API_KEY = process.env.GEMINI_API_KEY;

async function testGemini() {
  if (!API_KEY) {
    console.log("❌ API KEY NOT FOUND");
    console.log("Check your server/.env file.");
    return;
  }

  console.log("🔄 Testing Gemini API...");

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: "Reply with exactly: API WORKS" }
              ],
            },
          ],
          generationConfig: {
            maxOutputTokens: 30,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.log("❌ API TEST FAILED");
      console.log("Status:", response.status);
      console.log("Reason:", data.error?.message || data);
      return;
    }

    console.log("✅ API TEST SUCCESSFUL!");
    console.log(
      "Gemini response:",
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("") || "No text returned"
    );
  } catch (error) {
    console.log("❌ CONNECTION ERROR");
    console.log(error.message);
  }
}

testGemini();
