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
List<Integer> masks=new ArrayList<>();for(Object raw:list(d.get("words"))){String s=str(raw);int mask=0;boolean ok=true;for(char c:s.toCharArray()){int bit=1<<(c-'a');if((mask&bit)!=0){ok=false;break;}mask|=bit;}if(ok&&mask!=0)masks.add(mask);}class DFS{int go(int start,int mask){int best=Integer.bitCount(mask);for(int i=start;i<masks.size();i++)if((mask&masks.get(i))==0)best=Math.max(best,go(i+1,mask|masks.get(i)));return best;}}return new DFS().go(0,0);
    }
}
