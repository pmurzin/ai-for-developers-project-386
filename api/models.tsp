namespace BookingCalendar;

enum ErrorCode {
  VALIDATION_ERROR,
  SLOT_OUT_OF_WINDOW,
  MEETING_TYPE_NOT_FOUND,
  SLOT_TAKEN,
  NOT_FOUND,
  INTERNAL_ERROR,
}

@error
model ApiError {
  code: ErrorCode;
  message: string;
}

model MeetingType {
  @format("uuid")
  id: string;
  title: string;
  description: string;
  durationMinutes: int32;
  createdAt: utcDateTime;
}

model MeetingTypeList {
  items: MeetingType[];
}
