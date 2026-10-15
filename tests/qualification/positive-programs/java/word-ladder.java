import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
String start=str(d.get("begin")),end=str(d.get("end"));if(start.equals(end))return 1;Set<String> remaining=new HashSet<>();for(Object w:list(d.get("words")))remaining.add(str(w));if(!remaining.contains(end))return 0;remaining.remove(start);List<String> q=new ArrayList<>();List<Integer> dist=new ArrayList<>();q.add(start);dist.add(1);for(int i=0;i<q.size();i++){char[] word=q.get(i).toCharArray();for(int j=0;j<word.length;j++){char old=word[j];for(char c='a';c<='z';c++){word[j]=c;String next=new String(word);if(remaining.remove(next)){if(next.equals(end))return dist.get(i)+1;q.add(next);dist.add(dist.get(i)+1);}}word[j]=old;}}return 0;
    }
}
