
export async function formatText(text: string): Promise<string> {
  try {
    const response = await fetch('/.netlify/functions/format', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to format text due to a server error.');
    }

    const data = await response.json();
    return data.formattedText;
    
  } catch (error) {
    console.error("Error calling backend function:", error);
    throw new Error("Failed to format text due to an API error.");
  }
}
