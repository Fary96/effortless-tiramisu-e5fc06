
export default async (request) => {
  const password = process.env.GALLERY_PASSWORD;
  const token = process.env.NETLIFY_ACCESS_TOKEN;
  const siteId = process.env.SITE_ID;

  if (!password || !token || !siteId) {
    return new Response("Gallery setup is incomplete.", { status: 500 });
  }

  const suppliedPassword = request.headers.get("authorization") || "";

  if (suppliedPassword !== `Bearer ${password}`) {
    return new Response("Incorrect password.", { status: 401 });
  }

  try {
    const headers = {
      Authorization: `Bearer ${token}`
    };

    const formsResponse = await fetch(
      `https://api.netlify.com/api/v1/sites/${siteId}/forms`,
      { headers }
    );

    if (!formsResponse.ok) {
      throw new Error("Could not retrieve forms.");
    }

    const forms = await formsResponse.json();
    const form = forms.find(f => f.name === "singari-customer-photos");

    if (!form) {
      throw new Error("Customer photo form not found.");
    }

    const submissionsResponse = await fetch(
      `https://api.netlify.com/api/v1/forms/${form.id}/submissions?per_page=100`,
      { headers }
    );

    if (!submissionsResponse.ok) {
      throw new Error("Could not retrieve photos.");
    }

    const submissions = await submissionsResponse.json();

    const photos = submissions
      .map(submission => {
        const file = submission.data?.["customer-photo"];
        const url = typeof file === "string" ? file : file?.url;

        return url ? { url } : null;
      })
      .filter(Boolean);

    return Response.json({ photos });
  } catch (error) {
    return Response.json(
      { error: "Unable to load customer photos." },
      { status: 500 }
    );
  }
};
