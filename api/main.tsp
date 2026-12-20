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

model Health {
  status: "ok";
}

@route("/api/v1/meeting-types")
@get
@operationId("listMeetingTypes")
op listMeetingTypes(): MeetingTypeList | ApiError;
