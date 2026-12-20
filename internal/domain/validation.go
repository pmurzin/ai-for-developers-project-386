package domain

import (
	"fmt"
	"strings"
	"unicode/utf8"
)

const (
	// MaxTitleRunes is the maximum allowed meeting type title length.
	MaxTitleRunes = 100
	// MaxDescriptionRunes is the maximum allowed meeting type description length.
	MaxDescriptionRunes = 500
)

// Validation messages shared by the contract and domain validation.
const (
	MessageTitleRequired       = "Укажите название"
	MessageTitleTooLong        = "Название не должно превышать 100 символов"
	MessageDescriptionRequired = "Укажите описание"
	MessageDescriptionTooLong  = "Описание не должно превышать 500 символов"
)

// DurationValidationMessage returns the Russian duration validation message.
func DurationValidationMessage() string {
	params := DefaultCalendarParams
	return fmt.Sprintf(
		"Длительность — от %d до %d минут, кратно %d",
		params.MinDurationMinutes,
		params.MaxDurationMinutes,
		params.DurationStepMinutes,
	)
}

// MeetingTypeInput is a validated and normalized meeting type input.
type MeetingTypeInput struct {
	Title           string
	Description     string
	DurationMinutes int
}

// ValidateMeetingTypeInput trims and validates meeting type fields.
func ValidateMeetingTypeInput(title, description string, durationMinutes int) (MeetingTypeInput, error) {
	title = strings.TrimSpace(title)
	if title == "" {
		return MeetingTypeInput{}, NewValidationError(MessageTitleRequired)
	}
	if utf8.RuneCountInString(title) > MaxTitleRunes {
		return MeetingTypeInput{}, NewValidationError(MessageTitleTooLong)
	}

	description = strings.TrimSpace(description)
	if description == "" {
		return MeetingTypeInput{}, NewValidationError(MessageDescriptionRequired)
	}
	if utf8.RuneCountInString(description) > MaxDescriptionRunes {
		return MeetingTypeInput{}, NewValidationError(MessageDescriptionTooLong)
	}

	params := DefaultCalendarParams
	if durationMinutes < params.MinDurationMinutes ||
		durationMinutes > params.MaxDurationMinutes ||
		durationMinutes%params.DurationStepMinutes != 0 {
		return MeetingTypeInput{}, NewValidationError(DurationValidationMessage())
	}

	return MeetingTypeInput{
		Title:           title,
		Description:     description,
		DurationMinutes: durationMinutes,
	}, nil
}
