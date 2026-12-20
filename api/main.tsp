import "@typespec/http";
import "@typespec/openapi";
import "./models.tsp";

using Http;
using OpenAPI;

@service(#{ title: "Booking Calendar API" })
@info(#{ version: "1.0.0" })
namespace BookingCalendar;

@route("/healthz")
@get
@operationId("healthz")
op health(): Health;

@route("/api/v1/organizer")
@get
@operationId("getOrganizerProfile")
op getOrganizerProfile(): OrganizerProfile;

@route("/api/v1/meeting-types")
@get
@operationId("listMeetingTypes")
op listMeetingTypes(): MeetingTypeList | ApiError;

@route("/api/v1/meeting-types")
@post
@operationId("createMeetingType")
op createMeetingType(@body body: CreateMeetingTypeRequest): {
  @statusCode statusCode: 201;
  @body body: MeetingType;
} | ApiError;
