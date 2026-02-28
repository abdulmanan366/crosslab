import { APIClient } from "@cross-lab-project/api-client"

let apiClient: APIClient
let apiServer: string

async function callUpdateService(method: string, path: string, body?: object): Promise<Response> {
    return fetch(`${apiServer}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiClient.accessToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
    });
}

export async function login() {
    apiServer = (document.getElementById("server") as HTMLInputElement).value;
    const username = (document.getElementById("uname") as HTMLInputElement).value;
    const password = (document.getElementById("pwd") as HTMLInputElement).value;
    apiClient = new APIClient(apiServer)
    await apiClient.login(username, password, { method: "tui" });
    await loadEntries();
    document.getElementById("login-form")!.setAttribute("hidden", "true")
    document.getElementById("update-table")!.removeAttribute("hidden")
}

async function loadEntries() {
    const tb = document.getElementsByTagName("tbody")[0];
    tb.innerHTML = "";
    const response = await callUpdateService("GET", "/updates");
    const entries = await response.json();
    for (const entry of entries) {
        createRow(entry.device_id, entry.latest_version, entry.latest_version_link);
    }
}

export async function load() {
    await loadEntries();
}

function createRow(id: string, version: string, link: string) {
    const tb = document.getElementsByTagName("tbody")[0];
    const rowTemplate = document.querySelector<HTMLTemplateElement>('#rowTemplate')!.content;
    const row = document.importNode(rowTemplate, true);
    const inputs = row.querySelectorAll('input');
    inputs[0].value = id;
    inputs[1].value = version;
    inputs[2].value = link;
    const [changeButton, deleteButton] = Array.from(row.querySelectorAll('button'));
    changeButton.onclick = async () => {
        const newVersion = inputs[1].value;
        const newLink = inputs[2].value;
        await callUpdateService("PATCH", `/updates/${id}`, {
            device_id: id,
            latest_version: newVersion,
            latest_version_link: newLink,
        });
        await loadEntries();
    }
    deleteButton.onclick = async () => {
        await callUpdateService("DELETE", `/updates/${id}`);
        await loadEntries();
    }
    tb.appendChild(row);
}

export async function addEntry() {
    const newId = document.querySelector<HTMLInputElement>('#new-id')!.value;
    const newVersion = document.querySelector<HTMLInputElement>('#new-version')!.value;
    const newLink = document.querySelector<HTMLInputElement>('#new-link')!.value;
    const response = await callUpdateService("POST", "/updates", {
        device_id: newId,
        latest_version: newVersion,
        latest_version_link: newLink,
    });
    const entry = await response.json();
    createRow(entry.device_id, entry.latest_version, entry.latest_version_link);
    document.querySelector<HTMLInputElement>('#new-id')!.value = "";
    document.querySelector<HTMLInputElement>('#new-version')!.value = "";
    document.querySelector<HTMLInputElement>('#new-link')!.value = "";
}
