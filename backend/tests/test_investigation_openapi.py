from fastapi.testclient import TestClient


def test_investigation_and_evidence_openapi_schemas_are_documented(
    api_client: TestClient,
) -> None:
    response = api_client.get("/api/v1/openapi.json")
    specification = response.json()

    investigation_path = "/api/v1/workspaces/{workspace_id}/investigations"
    evidence_path = (
        "/api/v1/workspaces/{workspace_id}/investigations/"
        "{investigation_id}/evidence"
    )
    create_investigation = specification["paths"][investigation_path]["post"]
    create_evidence = specification["paths"][evidence_path]["post"]

    assert response.status_code == 200
    assert create_investigation["security"]
    assert create_evidence["security"]
    assert "401" in create_investigation["responses"]
    assert "403" in create_evidence["responses"]

    schemas = specification["components"]["schemas"]
    assert schemas["InvestigationStatus"]["enum"] == [
        "open",
        "investigating",
        "hypothesized",
        "resolved",
        "closed",
    ]
    assert schemas["InvestigationSeverity"]["enum"] == [
        "low",
        "medium",
        "high",
        "critical",
    ]
    assert schemas["EvidenceType"]["enum"] == [
        "stack_trace",
        "log",
        "code_snippet",
        "api_request",
        "api_response",
        "documentation",
        "error_message",
        "other",
    ]
    content_schema = schemas["EvidenceCreate"]["properties"]["content"]
    string_schema = next(
        option for option in content_schema["anyOf"] if option.get("type") == "string"
    )
    assert string_schema["maxLength"] == 1_000_000
