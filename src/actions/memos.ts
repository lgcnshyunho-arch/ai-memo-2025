'use server'

import { createClient } from '@/lib/supabase/server'
import { Memo, MemoFormData } from '@/types/memo'
import { Database } from '@/types/database'

type MemoRow = Database['public']['Tables']['memos']['Row']
type MemoInsert = Database['public']['Tables']['memos']['Insert']
type MemoUpdate = Database['public']['Tables']['memos']['Update']

// Helper function to convert database row to Memo interface
function dbRowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags || [],
    autoTags: row.auto_tags || [],
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  }
}

// Helper function to convert MemoFormData to database insert/update format
function memoFormDataToDb(formData: MemoFormData): Omit<MemoInsert, 'id' | 'created_at' | 'updated_at'> {
  return {
    title: formData.title,
    content: formData.content,
    category: formData.category,
    tags: formData.tags,
    auto_tags: formData.autoTags,
  }
}

export async function getMemos(): Promise<Memo[]> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('memos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching memos:', error)
      throw new Error('메모를 불러오는데 실패했습니다.')
    }

    return data.map(dbRowToMemo)
  } catch (error) {
    console.error('Error in getMemos:', error)
    throw error
  }
}

export async function getMemoById(id: string): Promise<Memo | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('memos')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // No rows returned
      }
      console.error('Error fetching memo:', error)
      throw new Error('메모를 불러오는데 실패했습니다.')
    }

    return dbRowToMemo(data)
  } catch (error) {
    console.error('Error in getMemoById:', error)
    throw error
  }
}

export async function createMemo(formData: MemoFormData): Promise<Memo> {
  try {
    const supabase = createClient()
    
    const dbData = memoFormDataToDb(formData)
    
    const { data, error } = await supabase
      .from('memos')
      .insert(dbData)
      .select()
      .single()

    if (error) {
      console.error('Error creating memo:', error)
      throw new Error('메모 생성에 실패했습니다.')
    }

    return dbRowToMemo(data)
  } catch (error) {
    console.error('Error in createMemo:', error)
    throw error
  }
}

export async function updateMemo(id: string, formData: MemoFormData): Promise<Memo> {
  try {
    const supabase = createClient()
    
    const dbData = memoFormDataToDb(formData)
    
    const { data, error } = await supabase
      .from('memos')
      .update(dbData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating memo:', error)
      throw new Error('메모 수정에 실패했습니다.')
    }

    return dbRowToMemo(data)
  } catch (error) {
    console.error('Error in updateMemo:', error)
    throw error
  }
}

export async function deleteMemo(id: string): Promise<void> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('memos')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting memo:', error)
      throw new Error('메모 삭제에 실패했습니다.')
    }
  } catch (error) {
    console.error('Error in deleteMemo:', error)
    throw error
  }
}

export async function getMemoStats(): Promise<{
  total: number
  byCategory: Record<string, number>
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('memos')
      .select('category')

    if (error) {
      console.error('Error fetching memo stats:', error)
      throw new Error('통계 정보를 불러오는데 실패했습니다.')
    }

    const total = data.length
    const byCategory = data.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return { total, byCategory }
  } catch (error) {
    console.error('Error in getMemoStats:', error)
    throw error
  }
}
