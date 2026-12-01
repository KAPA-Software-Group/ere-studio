"use client"

import { useState, type FormEvent } from "react"

const basinEndpoint = "https://usebasin.com/f/1790569a5d21"
const attachmentField = "attachments[]"

const statusMessages = {
  idle: "Typical response window: two business days.",
  sending: "Sending your inquiry…",
  sent: "Thank you. Your inquiry was submitted. We typically reply within two business days.",
  error: "We couldn’t submit your inquiry. Please try again.",
}

type FieldName =
  | "name"
  | "email"
  | "phone"
  | "location"

type BaseField = {
  label: string
  name: FieldName
  helper: string
  required?: boolean
  full?: boolean
}

type Field = BaseField & { type: string }

const fields: Field[] = [
  {
    label: "Name",
    name: "name",
    type: "text",
    helper: "Your name.",
    required: true,
  },
  {
    label: "Email",
    name: "email",
    type: "email",
    helper: "Where we can reach you.",
    required: true,
  },
  {
    label: "Phone number",
    name: "phone",
    type: "tel",
    helper: "Optional, if you prefer a call.",
  },
  {
    label: "Project location",
    name: "location",
    type: "text",
    helper: "City, region, or country.",
    full: true,
  },
]

const initialValues: Record<FieldName, string> = {
  name: "",
  email: "",
  phone: "",
  location: "",
}

function validate(values: Record<FieldName, string>) {
  const nextErrors: Partial<Record<FieldName, string>> = {}

  if (!values.name.trim()) nextErrors.name = "Add a contact name."

  const email = values.email.trim()
  if (!email) {
    nextErrors.email = "Add an email address."
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    nextErrors.email = "Use a valid email address."
  }

  return nextErrors
}

export function ContactForm() {
  const [values, setValues] = useState(initialValues)
  const [files, setFiles] = useState<string[]>([])
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [status, setStatus] = useState<keyof typeof statusMessages>("idle")
  const sending = status === "sending"

  const update = (name: FieldName, value: string) => {
    setValues((current) => ({ ...current, [name]: value }))
    setStatus("idle")
    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }))
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending) return

    const nextErrors = validate(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setStatus("idle")
      return
    }

    const form = event.currentTarget
    const formData = new FormData(form)
    if (files.length === 0) formData.delete(attachmentField)

    setStatus("sending")
    try {
      const response = await fetch(basinEndpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
      })

      if (!response.ok) {
        setStatus("error")
        return
      }

      form.reset()
      setValues(initialValues)
      setFiles([])
      setStatus("sent")
    } catch {
      setStatus("error")
    }
  }

  return (
    <form
      className="contact-form"
      action={basinEndpoint}
      method="post"
      encType="multipart/form-data"
      acceptCharset="UTF-8"
      onSubmit={onSubmit}
      noValidate
    >
      {fields.map((field) => (
        <label
          key={field.name}
          className={`form-field${field.full ? " form-field-wide" : ""}`}
        >
          <span>{field.label}</span>

          <input
            name={field.name}
            type={field.type}
            value={values[field.name]}
            aria-invalid={Boolean(errors[field.name])}
            aria-describedby={`${field.name}-helper ${field.name}-error`}
            required={field.required}
            disabled={sending}
            onChange={(event) => update(field.name, event.target.value)}
          />

          <small id={`${field.name}-helper`}>{field.helper}</small>
          <strong id={`${field.name}-error`} role="alert">
            {errors[field.name] ?? ""}
          </strong>
        </label>
      ))}

      <label className="form-field form-field-wide">
        <span>Inspiration upload</span>
        <input
          type="file"
          name={attachmentField}
          accept="image/*,.pdf"
          multiple
          disabled={sending}
          className="form-file"
          onChange={(event) => {
            setFiles(Array.from(event.target.files ?? []).map((f) => f.name))
            setStatus("idle")
          }}
        />
        <small id="inspiration-helper">
          {files.length
            ? `Selected: ${files.join(", ")}`
            : "Images or PDFs that capture the look you are after."}
        </small>
        <strong />
      </label>

      <div className="form-submit-row">
        <button
          type="submit"
          className="btn-primary form-submit"
          disabled={sending}
        >
          {sending ? "Sending…" : "Send inquiry"}
        </button>
        <p role="status">{statusMessages[status]}</p>
      </div>
    </form>
  )
}
