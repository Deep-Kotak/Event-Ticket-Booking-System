import { Prisma } from '../../../generated/prisma/client.js'

export function isUniqueConstraintViolation(
  error: unknown,
  field: string,
): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false
  }
  const target = error.meta?.target
  if (Array.isArray(target)) {
    return target.includes(field)
  }
  if (typeof target === 'string') {
    return target.includes(field)
  }
  // @prisma/adapter-pg surfaces the constraint index name (e.g. "User_email_key")
  const driverCause = (error.meta as Record<string, unknown> | undefined)
    ?.driverAdapterError as
    | { cause?: { constraint?: { fields?: string[]; index?: string } } }
    | undefined
  const constraint = driverCause?.cause?.constraint
  if (Array.isArray(constraint?.fields) && constraint.fields.includes(field)) {
    return true
  }
  return (
    typeof constraint?.index === 'string' &&
    constraint.index.includes(`_${field}_`)
  )
}

export function isForeignKeyViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2003'
  )
}
