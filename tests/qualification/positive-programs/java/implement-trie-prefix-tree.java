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

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Trie root=new Trie();List<Object> out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object> o=obj(raw);String op=str(o.get("op"));if(op.equals("insert")){insert(root,str(o.get("word")));out.add(null);}else{String word=str(o.get(op.equals("search")?"word":"prefix"));Trie t=find(root,word);out.add(t!=null&&(!op.equals("search")||word.equals(t.word)));}}return out;
    }
}
