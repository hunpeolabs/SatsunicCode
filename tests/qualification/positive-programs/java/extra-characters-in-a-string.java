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
Trie root=new Trie();for(Object w:list(d.get("dictionary")))insert(root,str(w));String s=str(d.get("text"));int[] dp=new int[s.length()+1];for(int i=s.length()-1;i>=0;i--){dp[i]=1+dp[i+1];Trie t=root;for(int j=i;j<s.length();j++){t=t.next.get(s.charAt(j));if(t==null)break;if(t.word!=null)dp[i]=Math.min(dp[i],dp[j+1]);}}return dp[0];
    }
}
