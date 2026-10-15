import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static class Trie { Map<Character,Trie> next=new HashMap<>(); String word; }
static void insert(Trie r,String w){for(char c:w.toCharArray())r=r.next.computeIfAbsent(c,k->new Trie());r.word=w;}
static Trie find(Trie r,String w){for(char c:w.toCharArray()){r=r.next.get(c);if(r==null)return null;}return r;}
static boolean search(Trie r,String w,int i){if(i==w.length())return r.word!=null;char c=w.charAt(i);if(c!='.')return r.next.containsKey(c)&&search(r.next.get(c),w,i+1);for(Trie t:r.next.values())if(search(t,w,i+1))return true;return false;}
static void visit(char[][] b,boolean[][] used,int r,int c,Trie t,Set<String> out){if(r<0||c<0||r>=b.length||c>=b[r].length||used[r][c])return;t=t.next.get(b[r][c]);if(t==null)return;if(t.word!=null){out.add(t.word);t.word=null;}used[r][c]=true;visit(b,used,r+1,c,t,out);visit(b,used,r-1,c,t,out);visit(b,used,r,c+1,t,out);visit(b,used,r,c-1,t,out);used[r][c]=false;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Trie root=new Trie();for(Object w:list(d.get("words")))insert(root,str(w));List<Object> rows=list(d.get("board"));char[][] b=new char[rows.size()][];boolean[][] used=new boolean[rows.size()][];for(int i=0;i<b.length;i++){Object row=rows.get(i);if(row instanceof String)b[i]=str(row).toCharArray();else{List<Object> cells=list(row);b[i]=new char[cells.size()];for(int j=0;j<b[i].length;j++)b[i][j]=str(cells.get(j)).charAt(0);}used[i]=new boolean[b[i].length];}Set<String> out=new LinkedHashSet<>();for(int i=0;i<b.length;i++)for(int j=0;j<b[i].length;j++)visit(b,used,i,j,root,out);return new ArrayList<>(out);
    }
}
